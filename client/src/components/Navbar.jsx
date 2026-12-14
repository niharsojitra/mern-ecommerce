import { Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore.js";
import { useCartStore } from "../store/cartStore";

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const cartCount = useCartStore((s) => s.cart.totalItems);

  return (
    <nav className="bg-white border-b sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-bold text-xl text-indigo-600">
          ShopEasy
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link to="/cart" className="hover:text-indigo-600">
            Cart
            {cartCount > 0 && (
              <span className="ml-1 bg-indigo-600 text-white text-xs rounded-full px-1.5 py-0.5">
                {cartCount}
              </span>
            )}
          </Link>
          {user ? (
            <>
              {user.role === "admin" && (
                <Link to="/admin" className="hover:text-indigo-600">
                  Admin
                </Link>
              )}
              <Link to="/orders" className="hover:text-indigo-600">Orders</Link>
              <span className="text-gray-500">
                Hi, {user.name.split(" ")[0]}
              </span>
              
              <button onClick={logout} className="text-red-600 hover:underline">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-indigo-600">
                Login
              </Link>
              <Link
                to="/register"
                className="bg-indigo-600 text-white px-3 py-1.5 rounded hover:bg-indigo-700"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
