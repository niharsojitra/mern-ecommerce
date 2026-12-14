import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

const LOW_STOCK = 5;

const fail = (res, status, message) => {
  res.status(status);
  throw new Error(message);
};

// GET /api/admin/stats?days=7|30
export const getStats = async (req, res, next) => {
  try {
    const days = Number(req.query.days) === 30 ? 30 : 7;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const tz = "Asia/Kolkata";

    const [totals, daily, byStatus, topProducts, recentOrders, users, products, lowStock] =
      await Promise.all([
        Order.aggregate([
          { $match: { paymentStatus: "paid" } },
          { $group: { _id: null, revenue: { $sum: "$totalPrice" }, orders: { $sum: 1 } } },
        ]),
        Order.aggregate([
          { $match: { paymentStatus: "paid", paidAt: { $gte: since } } },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt", timezone: tz } },
              revenue: { $sum: "$totalPrice" },
              orders: { $sum: 1 },
            },
          },
        ]),
        Order.aggregate([
          { $match: { orderStatus: { $ne: "pending" } } },
          { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
        ]),
        Order.aggregate([
          { $match: { paymentStatus: "paid" } },
          { $unwind: "$items" },
          {
            $group: {
              _id: "$items.product",
              name: { $first: "$items.name" },
              qty: { $sum: "$items.qty" },
              revenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } },
            },
          },
          { $sort: { qty: -1 } },
          { $limit: 5 },
        ]),
        Order.find({ orderStatus: { $ne: "pending" } })
          .sort({ createdAt: -1 })
          .limit(5)
          .populate("user", "name email"),
        User.countDocuments({ role: "user" }),
        Product.countDocuments(),
        Product.countDocuments({ stock: { $lte: LOW_STOCK } }),
      ]);

    // Fill days with no sales so the chart has no gaps
    const byDay = new Map(daily.map((d) => [d._id, d]));
    const sales = Array.from({ length: days }, (_, i) => {
      const date = new Date(Date.now() - (days - 1 - i) * 24 * 60 * 60 * 1000)
        .toLocaleDateString("en-CA", { timeZone: tz }); // YYYY-MM-DD
      return { date, revenue: byDay.get(date)?.revenue || 0, orders: byDay.get(date)?.orders || 0 };
    });

    res.json({
      revenue: totals[0]?.revenue || 0,
      paidOrders: totals[0]?.orders || 0,
      users,
      products,
      lowStock,
      sales,
      byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
      topProducts,
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/orders?status=&page=&limit=
export const getAllOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);

    const filter = { orderStatus: { $ne: "pending" } }; // hide unpaid attempts
    if (["placed", "shipped", "delivered", "cancelled"].includes(status)) {
      filter.orderStatus = status;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("user", "name email"),
      Order.countDocuments(filter),
    ]);

    res.json({ orders, page, pages: Math.ceil(total / limit), total });
  } catch (err) {
    next(err);
  }
};

// Allowed status changes. Delivered and cancelled are final.
const TRANSITIONS = {
  placed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
};

// PUT /api/admin/orders/:id/status   { status }
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) fail(res, 404, "Order not found");

    const allowed = TRANSITIONS[order.orderStatus] || [];
    if (!allowed.includes(status)) {
      fail(res, 400, `Cannot change an order from "${order.orderStatus}" to "${status}"`);
    }

    const update = { orderStatus: status };
    if (status === "cancelled") update.paymentStatus = "refund_pending";

    // Atomic claim: only one request can make this transition,
    // so stock can never be restored twice.
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, orderStatus: order.orderStatus },
      { $set: update },
      { new: true }
    );
    if (!claimed) fail(res, 409, "This order was just updated. Refresh and try again.");

    if (status === "cancelled") {
      await Promise.all(
        claimed.items.map((i) =>
          Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })
        )
      );
    }

    res.json(claimed);
  } catch (err) {
    next(err);
  }
};