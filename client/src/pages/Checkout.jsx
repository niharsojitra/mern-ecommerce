import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";
import { formatPrice } from "../utils/format";
import { loadRazorpay } from "../utils/razorpay";

const FREE_SHIPPING_ABOVE = 999;
const SHIPPING_FEE = 49;

const fields = [
  { name: "fullName", label: "Full name", span: 2 },
  { name: "phone", label: "Mobile number (10 digits)", type: "tel", span: 2 },
  { name: "line1", label: "Address line 1", span: 2 },
  { name: "line2", label: "Address line 2 (optional)", span: 2, optional: true },
  { name: "city", label: "City" },
  { name: "state", label: "State" },
  { name: "pincode", label: "Pincode", type: "tel" },
];

export default function Checkout() {
  const user = useAuthStore((s) => s.user);
  const { cart, fetchCart } = useCartStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: user?.name || "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // For display only. The server recalculates everything.
  const shipping = cart.totalPrice >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  const total = cart.totalPrice + shipping;

  if (cart.items.length === 0) {
    return (
      <div className="text-center mt-16">
        <p className="text-gray-500 mb-4">Your cart is empty.</p>
        <Link to="/" className="text-indigo-600 hover:underline">Continue shopping</Link>
      </div>
    );
  }

  const handlePay = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Could not load the payment window. Check your internet or ad blocker.");

      const { data } = await api.post("/orders/checkout", { shippingAddress: form });

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        order_id: data.razorpayOrderId,
        name: "ShopEasy",
        description: "Order payment",
        prefill: { name: form.fullName, email: user.email, contact: form.phone },
        theme: { color: "#4f46e5" },
        handler: async (response) => {
          // response has razorpay_payment_id, razorpay_order_id, razorpay_signature
          try {
            await api.post("/orders/verify", { orderId: data.orderId, ...response });
            navigate(`/orders/${data.orderId}`, { replace: true, state: { justPaid: true } });
            fetchCart(); // cart is now empty on the server
          } catch (err) {
            setError(err.response?.data?.message || "Payment verification failed. If money was deducted, contact support.");
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });

      rzp.on("payment.failed", (resp) => {
        setError(resp.error?.description || "Payment failed. Please try again.");
        setBusy(false);
      });

      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not start payment");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handlePay} className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-white border rounded-lg p-5">
        <h1 className="text-2xl font-semibold mb-4">Shipping address</h1>
        <div className="grid grid-cols-2 gap-3">
          {fields.map((f) => (
            <input
              key={f.name}
              type={f.type || "text"}
              placeholder={f.label}
              required={!f.optional}
              value={form[f.name]}
              onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
              className={`border rounded px-3 py-2 ${f.span === 2 ? "col-span-2" : ""}`}
            />
          ))}
        </div>
        {error && <p className="text-red-600 text-sm mt-4">{error}</p>}
      </div>

      <aside className="bg-white border rounded-lg p-4 h-fit">
        <h2 className="font-semibold mb-3">Order summary</h2>
        <ul className="text-sm space-y-1 mb-3">
          {cart.items.map(({ product, qty, lineTotal }) => (
            <li key={product._id} className="flex justify-between gap-2">
              <span className="truncate">{product.name} × {qty}</span>
              <span>{formatPrice(lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between text-sm border-t pt-2">
          <span>Subtotal</span><span>{formatPrice(cart.totalPrice)}</span>
        </div>
        <div className="flex justify-between text-sm mb-3">
          <span>Shipping</span><span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
        </div>
        <div className="flex justify-between font-semibold border-t pt-3">
          <span>Total</span><span>{formatPrice(total)}</span>
        </div>
        <button
          disabled={busy}
          className="w-full mt-4 bg-indigo-600 text-white py-2.5 rounded hover:bg-indigo-700 disabled:opacity-60"
        >
          {busy ? "Processing..." : `Pay ${formatPrice(total)}`}
        </button>
        <p className="text-xs text-gray-500 mt-2 text-center">Secure payment by Razorpay</p>
      </aside>
    </form>
  );
}