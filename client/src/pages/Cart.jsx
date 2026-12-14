import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCartStore } from "../store/cartStore";
import { formatPrice } from "../utils/format";

export default function Cart() {
  const { cart, updateQty, removeItem } = useCartStore();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const run = async (fn) => {
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="text-center mt-16">
        <p className="text-gray-500 mb-4">Your cart is empty.</p>
        <Link to="/" className="text-indigo-600 hover:underline">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-3">
        <h1 className="text-2xl font-semibold mb-2">Your cart</h1>
        {error && <p className="text-red-600 text-sm">{error}</p>}

        {cart.items.map(({ product, qty, unitPrice, lineTotal }) => (
          <div key={product._id} className="flex gap-4 bg-white border rounded-lg p-3">
            <Link to={`/product/${product._id}`} className="w-24 h-24 bg-gray-100 rounded overflow-hidden shrink-0">
              {product.images?.[0] && (
                <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover" />
              )}
            </Link>

            <div className="flex-1 min-w-0">
              <Link to={`/product/${product._id}`} className="font-medium hover:text-indigo-600 line-clamp-2">
                {product.name}
              </Link>
              <p className="text-sm text-gray-500 mt-1">{formatPrice(unitPrice)} each</p>

              <div className="flex items-center gap-4 mt-2">
                <div className="flex items-center border rounded">
                  <button
                    disabled={qty <= 1}
                    onClick={() => run(() => updateQty(product._id, qty - 1))}
                    className="px-2.5 py-1 hover:bg-gray-100 disabled:opacity-40"
                  >−</button>
                  <span className="px-3 text-sm">{qty}</span>
                  <button
                    disabled={qty >= product.stock}
                    onClick={() => run(() => updateQty(product._id, qty + 1))}
                    className="px-2.5 py-1 hover:bg-gray-100 disabled:opacity-40"
                  >+</button>
                </div>
                <button
                  onClick={() => run(() => removeItem(product._id))}
                  className="text-sm text-red-600 hover:underline"
                >Remove</button>
              </div>
            </div>

            <div className="font-semibold">{formatPrice(lineTotal)}</div>
          </div>
        ))}
      </div>

      <aside className="bg-white border rounded-lg p-4 h-fit">
        <h2 className="font-semibold mb-3">Order summary</h2>
        <div className="flex justify-between text-sm mb-1">
          <span>Items ({cart.totalItems})</span>
          <span>{formatPrice(cart.totalPrice)}</span>
        </div>
        <div className="flex justify-between text-sm mb-3 text-gray-500">
          <span>Shipping</span>
          <span>Calculated at checkout</span>
        </div>
        <div className="flex justify-between font-semibold border-t pt-3">
          <span>Total</span>
          <span>{formatPrice(cart.totalPrice)}</span>
        </div>
        <button
          onClick={() => navigate("/checkout")}
          className="w-full mt-4 bg-indigo-600 text-white py-2.5 rounded hover:bg-indigo-700"
        >
          Proceed to checkout
        </button>
      </aside>
    </div>
  );
}