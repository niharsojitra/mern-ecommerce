import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";

import { useAuthStore } from "./store/authStore";
import { useCartStore } from "./store/cartStore";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./routes/ProtectRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import OrderDetails from "./pages/OrderDetails";
import AdminLayout from "./pages/admin/AdminLayout";
import Dashboard from "./pages/admin/DashBoard";
import AdminProducts from "./pages/admin/AdminProducts";
import ProductForm from "./pages/admin/ProductForm";
import AdminOrders from "./pages/admin/AdminOrders";

export default function App() {
  const { init, loading, user } = useAuthStore();
  const { fetchCart, reset } = useCartStore();

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (user) {
      fetchCart();
    } else {
      reset();
    }
  }, [user, fetchCart, reset]);

  if (loading) {
    return <p className="p-8 text-gray-500">Loading...</p>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-6">
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/product/:id" element={<ProductDetails />} />

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<OrderDetails />} />
          </Route>

          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:id/edit" element={<ProductForm />} />
              <Route path="orders" element={<AdminOrders />} />
            </Route>
          </Route>
        </Routes>
      </main>
    </div>
  );
}
