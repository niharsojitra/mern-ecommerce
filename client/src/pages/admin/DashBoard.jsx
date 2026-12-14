import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import api from "../../api/axios";
import StatusBadge from "../../components/StatusBadge";
import { formatPrice } from "../../utils/format";

const shortDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function Card({ label, value, warn }) {
  return (
    <div className="bg-white border rounded-lg p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-2xl font-semibold mt-1 ${warn ? "text-red-600" : ""}`}>{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [days, setDays] = useState(7);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/stats", { params: { days } })
      .then((r) => setStats(r.data))
      .catch((e) => setError(e.response?.data?.message || "Could not load stats"));
  }, [days]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!stats) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card label="Total revenue" value={formatPrice(stats.revenue)} />
        <Card label="Paid orders" value={stats.paidOrders} />
        <Card label="Customers" value={stats.users} />
        <Card label="Low stock products" value={stats.lowStock} warn={stats.lowStock > 0} />
      </div>

      <div className="bg-white border rounded-lg p-4">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold">Sales</h2>
          <div className="flex gap-1 text-sm">
            {[7, 30].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1 rounded ${days === d ? "bg-indigo-600 text-white" : "bg-gray-100"}`}
              >
                {d} days
              </button>
            ))}
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.sales}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tickFormatter={shortDate} fontSize={12} />
              <YAxis fontSize={12} width={60} />
              <Tooltip
                labelFormatter={shortDate}
                formatter={(v, name) => [name === "revenue" ? formatPrice(v) : v, name]}
              />
              <Bar dataKey="revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border rounded-lg p-4">
          <h2 className="font-semibold mb-3">Orders by status</h2>
          <div className="flex flex-wrap gap-4">
            {["placed", "shipped", "delivered", "cancelled"].map((s) => (
              <div key={s} className="text-center">
                <p className="text-2xl font-semibold">{stats.byStatus[s] || 0}</p>
                <StatusBadge status={s} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border rounded-lg p-4">
          <h2 className="font-semibold mb-3">Top selling products</h2>
          {stats.topProducts.length === 0 ? (
            <p className="text-sm text-gray-500">No sales yet.</p>
          ) : (
            <ul className="text-sm space-y-2">
              {stats.topProducts.map((p) => (
                <li key={p._id} className="flex justify-between gap-2">
                  <span className="truncate">{p.name}</span>
                  <span className="text-gray-500 shrink-0">{p.qty} sold · {formatPrice(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="bg-white border rounded-lg p-4">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold">Recent orders</h2>
          <Link to="/admin/orders" className="text-sm text-indigo-600 hover:underline">View all</Link>
        </div>
        {stats.recentOrders.length === 0 ? (
          <p className="text-sm text-gray-500">No orders yet.</p>
        ) : (
          <ul className="divide-y text-sm">
            {stats.recentOrders.map((o) => (
              <li key={o._id} className="flex justify-between items-center py-2">
                <Link to={`/orders/${o._id}`} className="hover:text-indigo-600">
                  #{o._id.slice(-8).toUpperCase()} · {o.user?.name || "Deleted user"}
                </Link>
                <span className="flex items-center gap-3">
                  {formatPrice(o.totalPrice)} <StatusBadge status={o.orderStatus} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}