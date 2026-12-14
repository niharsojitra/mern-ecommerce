import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import { formatPrice } from "../utils/format";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/orders/mine")
      .then((r) => setOrders(r.data))
      .catch((e) => setError(e.response?.data?.message || "Could not load orders"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  if (orders.length === 0) {
    return (
      <div className="text-center mt-16">
        <p className="text-gray-500 mb-4">You have no orders yet.</p>
        <Link to="/" className="text-indigo-600 hover:underline">Start shopping</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">My orders</h1>
      <div className="space-y-3">
        {orders.map((o) => (
          <Link
            key={o._id}
            to={`/orders/${o._id}`}
            className="block bg-white border rounded-lg p-4 hover:shadow-sm"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-500">
                  #{o._id.slice(-8).toUpperCase()} · {new Date(o.createdAt).toLocaleDateString("en-IN")}
                </p>
                <p className="text-sm mt-1">
                  {o.items.length} item{o.items.length > 1 ? "s" : ""} · {formatPrice(o.totalPrice)}
                </p>
              </div>
              <StatusBadge status={o.orderStatus} />
            </div>
            <div className="flex gap-2 mt-3">
              {o.items.slice(0, 4).map((i) => (
                <div key={i.product} className="w-12 h-12 bg-gray-100 rounded overflow-hidden">
                  {i.image && <img src={i.image} alt={i.name} className="w-full h-full object-cover" />}
                </div>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}