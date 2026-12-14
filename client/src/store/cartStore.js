import { create } from "zustand";
import api from "../api/axios";

const empty = { items: [], totalItems: 0, totalPrice: 0 };

export const useCartStore = create((set) => ({
  cart: empty,

  fetchCart: async () => {
    try {
      const { data } = await api.get("/cart");
      set({ cart: data });
    } catch {
      /* ignore, user may be logged out */
    }
  },

  addToCart: async (productId, qty = 1) => {
    const { data } = await api.post("/cart/items", { productId, qty });
    set({ cart: data });
  },

  updateQty: async (productId, qty) => {
    const { data } = await api.put(`/cart/items/${productId}`, { qty });
    set({ cart: data });
  },

  removeItem: async (productId) => {
    const { data } = await api.delete(`/cart/items/${productId}`);
    set({ cart: data });
  },

  reset: () => set({ cart: empty }),
}));