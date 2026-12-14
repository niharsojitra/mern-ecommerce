import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";
import StatusBadge from "../../components/StatusBadge";
import { formatPrice } from "../../utils/format";

const TABS = ["all", "placed", "shipped", "delivered", "cancelled"];
const NEXT = { placed: ["shipped", "cancelled"], shipped: ["delivered", "cancelled"] };

export default function AdminOrders() {
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    api
      .get("/admin/orders", { params: { status: tab, page, limit: 10 } })
      .then((r) => { setOrders(r.data.orders); setPages(r.data.pages); })
      .catch((e) => setError(e.response?.data?.message || "Could not load orders"))
      .finally(() => setLoading(false));
  }, [tab, page]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (order, status) => {
    if (
      status === "cancelled" &&
      !window.confirm(
        "Cancel this order? Stock will be restored. You must refund the payment from the Razorpay dashboard."
      )
    ) return;

    setError("");
    try {
      const { data } = await api.put(`/admin/orders/${order._id}/status`, { status });
      setOrders((list) =>
        list.map((o) => (o._id === data._id ? { ...o, ...data, user: o.user } : o))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not update order");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Orders</h1>

      <div className="flex flex-wrap gap-2 mb-4">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setPage(1); }}
            className={`px-3 py-1 rounded text-sm capitalize ${tab === t ? "bg-indigo-600 text-white" : "bg-white border"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      <div className="bg-white border rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Total</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Status</th>
              <th className="p-3">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={6} className="p-4 text-gray-500">Loading...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={6} className="p-4 text-gray-500">No orders found.</td></tr>
            ) : (
              orders.map((o) => (
                <tr key={o._id}>
                  <td className="p-3">
                    <Link to={`/orders/${o._id}`} className="text-indigo-600 hover:underline">
                      #{o._id.slice(-8).toUpperCase()}
                    </Link>
                    <p className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleDateString("en-IN")}</p>
                  </td>
                  <td className="p-3">
                    {o.user?.name || "Deleted user"}
                    <p className="text-xs text-gray-500">{o.user?.email}</p>
                  </td>
                  <td className="p-3">{formatPrice(o.totalPrice)}</td>
                  <td className="p-3">
                    {o.paymentStatus === "refund_pending" ? (
                      <span className="text-xs font-medium px-2 py-1 rounded bg-amber-100 text-amber-700">Refund due</span>
                    ) : (
                      <span className="capitalize">{o.paymentStatus}</span>
                    )}
                  </td>
                  <td className="p-3"><StatusBadge status={o.orderStatus} /></td>
                  <td className="p-3 whitespace-nowrap">
                    {(NEXT[o.orderStatus] || []).map((s) => (
                      <button
                        key={s}
                        onClick={() => changeStatus(o, s)}
                        className={`mr-2 text-xs px-2 py-1 rounded border capitalize ${
                          s === "cancelled" ? "text-red-600 border-red-200 hover:bg-red-50" : "hover:bg-gray-100"
                        }`}
                      >
                        {s === "cancelled" ? "Cancel" : `Mark ${s}`}
                      </button>
                    ))}
                    {!NEXT[o.orderStatus] && <span className="text-gray-400">-</span>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={pages} onChange={setPage} />
    </div>
  );
}