import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import { formatPrice } from "../utils/format";

export default function OrderDetails() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((r) => setOrder(r.data))
      .catch((e) => setError(e.response?.data?.message || "Order not found"));
  }, [id]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!order) return <p className="text-gray-500">Loading...</p>;

  const a = order.shippingAddress;

  return (
    <div className="max-w-3xl mx-auto">
      {location.state?.justPaid && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 mb-4">
          Payment successful! Your order has been placed.
        </div>
      )}

      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-semibold">Order #{order._id.slice(-8).toUpperCase()}</h1>
          <p className="text-sm text-gray-500">
            Placed on {new Date(order.createdAt).toLocaleString("en-IN")}
          </p>
        </div>
        <StatusBadge status={order.orderStatus} />
      </div>

      <div className="bg-white border rounded-lg divide-y">
        {order.items.map((i) => (
          <Link key={i.product} to={`/product/${i.product}`} className="flex gap-4 p-3 hover:bg-gray-50">
            <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden shrink-0">
              {i.image && <img src={i.image} alt={i.name} className="w-full h-full object-cover" />}
            </div>
            <div className="flex-1">
              <p className="font-medium">{i.name}</p>
              <p className="text-sm text-gray-500">{formatPrice(i.price)} × {i.qty}</p>
            </div>
            <p className="font-semibold">{formatPrice(i.price * i.qty)}</p>
          </Link>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        <div className="bg-white border rounded-lg p-4 text-sm">
          <h2 className="font-semibold mb-2">Shipping to</h2>
          <p>{a.fullName}</p>
          <p>{a.line1}{a.line2 && `, ${a.line2}`}</p>
          <p>{a.city}, {a.state} {a.pincode}</p>
          <p>Phone: {a.phone}</p>
        </div>

        <div className="bg-white border rounded-lg p-4 text-sm">
          <h2 className="font-semibold mb-2">Payment</h2>
          <div className="flex justify-between"><span>Items</span><span>{formatPrice(order.itemsPrice)}</span></div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>{order.shippingPrice === 0 ? "Free" : formatPrice(order.shippingPrice)}</span>
          </div>
          <div className="flex justify-between font-semibold border-t mt-2 pt-2">
            <span>Total</span><span>{formatPrice(order.totalPrice)}</span>
          </div>
          <p className="text-gray-500 mt-2 capitalize">Status: {order.paymentStatus.replace("_", " ")}</p>
        </div>
      </div>
    </div>
  );
}