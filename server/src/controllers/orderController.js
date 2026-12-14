import crypto from "crypto";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import razorpay from "../config/razorpay.js";

const FREE_SHIPPING_ABOVE = 999;
const SHIPPING_FEE = 49;

const unitPriceOf = (p) =>
  p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;

const fail = (res, status, message) => {
  res.status(status);
  throw new Error(message);
};

// Accept only the fields we expect (no mass assignment)
const cleanAddress = (res, a = {}) => {
  const required = ["fullName", "phone", "line1", "city", "state", "pincode"];
  const missing = required.filter((k) => !String(a[k] ?? "").trim());
  if (missing.length)
    fail(res, 400, `Missing address fields: ${missing.join(", ")}`);
  if (!/^[6-9]\d{9}$/.test(String(a.phone).trim()))
    fail(res, 400, "Enter a valid 10-digit mobile number");
  if (!/^\d{6}$/.test(String(a.pincode).trim()))
    fail(res, 400, "Enter a valid 6-digit pincode");

  return {
    fullName: String(a.fullName).trim(),
    phone: String(a.phone).trim(),
    line1: String(a.line1).trim(),
    line2: String(a.line2 ?? "").trim(),
    city: String(a.city).trim(),
    state: String(a.state).trim(),
    pincode: String(a.pincode).trim(),
  };
};

// POST /api/orders/checkout   { shippingAddress }
export const createCheckout = async (req, res, next) => {
  try {
    const shippingAddress = cleanAddress(res, req.body.shippingAddress);

    const cart = await Cart.findOne({ user: req.user._id }).populate(
      "items.product",
    );
    const lines = (cart?.items || []).filter((i) => i.product);
    if (lines.length === 0) fail(res, 400, "Your cart is empty");

    for (const { product, qty } of lines) {
      if (product.stock < qty) {
        fail(
          res,
          400,
          `"${product.name}" has only ${product.stock} left in stock`,
        );
      }
    }

    // Every price comes from the database, never from the client
    const items = lines.map(({ product, qty }) => ({
      product: product._id,
      name: product.name,
      image: product.images?.[0]?.url,
      price: unitPriceOf(product),
      qty,
    }));

    const itemsPrice = items.reduce((s, i) => s + i.price * i.qty, 0);
    const shippingPrice = itemsPrice >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
    const totalPrice = itemsPrice + shippingPrice;

    const order = await Order.create({
      user: req.user._id,
      items,
      shippingAddress,
      itemsPrice,
      shippingPrice,
      totalPrice,
    });

    // Razorpay amounts are in paise (₹1 = 100 paise)
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(totalPrice * 100),
      currency: "INR",
      receipt: order._id.toString(),
    });

    order.razorpayOrderId = rzpOrder.id;
    await order.save();

    res.status(201).json({
      orderId: order._id,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/orders/verify   { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }
export const verifyPayment = async (req, res, next) => {
  try {
    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) fail(res, 404, "Order not found");

    // Idempotent: a repeated call must not reduce stock twice
    if (order.paymentStatus === "paid") return res.json(order);
    if (order.paymentStatus === "refund_pending") {
      fail(
        res,
        409,
        "This order could not be fulfilled. Your payment will be refunded.",
      );
    }
    if (order.razorpayOrderId !== razorpay_order_id)
      fail(res, 400, "Order mismatch");

    // Signature check: proves the payment really came from Razorpay
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(String(razorpay_signature ?? ""));
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!valid) {
      order.paymentStatus = "failed";
      await order.save();
      fail(res, 400, "Payment verification failed");
    }

    // Reduce stock atomically; the condition prevents overselling
    const reduced = [];
    for (const item of order.items) {
      const result = await Product.updateOne(
        { _id: item.product, stock: { $gte: item.qty } },
        { $inc: { stock: -item.qty } },
      );
      if (result.modifiedCount === 0) {
        // Someone bought the last unit first: undo and flag for refund
        await Promise.all(
          reduced.map((r) =>
            Product.updateOne({ _id: r.product }, { $inc: { stock: r.qty } }),
          ),
        );
        order.paymentStatus = "refund_pending";
        order.orderStatus = "cancelled";
        order.razorpayPaymentId = razorpay_payment_id;
        order.note = `Paid but "${item.name}" went out of stock. Refund needed.`;
        await order.save();
        fail(
          res,
          409,
          "Sorry, an item just went out of stock. Your payment will be refunded.",
        );
      }
      reduced.push(item);
    }

    order.paymentStatus = "paid";
    order.orderStatus = "placed";
    order.razorpayPaymentId = razorpay_payment_id;
    order.paidAt = new Date();
    await order.save();

    await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });

    res.json(order);
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/mine
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
      orderStatus: { $ne: "pending" }, // hide unpaid attempts
    }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id  (owner or admin)
export const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) fail(res, 404, "Order not found");

    const isOwner = order.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") fail(res, 403, "Not allowed");

    res.json(order);
  } catch (err) {
    next(err);
  }
};
