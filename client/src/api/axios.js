
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

let accessToken = null;
let onAuthFail = () => {};
let refreshPromise = null;

export const setAccessToken = (t) => {
  accessToken = t;
};

export const setAuthFailHandler = (fn) => {
  onAuthFail = fn;
};

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Request interceptor
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Response interceptor
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isAuthRoute = original?.url?.includes("/auth/");

    if (
      original &&
      error.response?.status === 401 &&
      !original._retry &&
      !isAuthRoute
    ) {
      original._retry = true;

      try {
        refreshPromise ??= axios
          .post(
            `${API_URL}/auth/refresh`,
            {},
            { withCredentials: true }
          )
          .finally(() => {
            refreshPromise = null;
          });

        const { data } = await refreshPromise;

        setAccessToken(data.accessToken);

        original.headers.Authorization =
          `Bearer ${data.accessToken}`;

        return api(original);
      } catch (e) {
        setAccessToken(null);
        onAuthFail();
      }
    }

    return Promise.reject(error);
  }
);

export default api;
