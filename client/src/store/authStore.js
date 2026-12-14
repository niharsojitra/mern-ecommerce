
import { create } from "zustand";
import api, {
  setAccessToken,
  setAuthFailHandler,
} from "../api/axios.js";

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,

  // Initialize authentication
  init: async () => {
    try {
      const { data } = await api.post("/auth/refresh");

      setAccessToken(data.accessToken);

      const me = await api.get("/auth/me");

      set({
        user: me.data,
        loading: false,
      });
    } catch (error) {
      setAccessToken(null);
      set({
        user: null,
        loading: false,
      });
    }
  },

  // Login user
  login: async (email, password) => {
    const { data } = await api.post("/auth/login", {
      email,
      password,
    });

    setAccessToken(data.accessToken);

    set({
      user: data.user,
    });
  },

  // Register user
  register: async (name, email, password) => {
    const { data } = await api.post("/auth/register", {
      name,
      email,
      password,
    });

    setAccessToken(data.accessToken);

    set({
      user: data.user,
    });
  },

  // Logout user
  logout: async () => {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      console.error("Logout failed:", error);
    }

    setAccessToken(null);

    set({
      user: null,
    });
  },
}));

// Handle authentication failure
setAuthFailHandler(() => {
  setAccessToken(null);
  useAuthStore.setState({
    user: null,
  });
});
