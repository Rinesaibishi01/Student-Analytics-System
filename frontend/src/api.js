import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

// Token-i i shtohet çdo kërkese në një vend të vetëm
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Sesioni i skaduar e kthen përdoruesin te ballina
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config.url.startsWith("/auth/")) {
      localStorage.clear();
      window.location.assign("/");
    }
    return Promise.reject(error);
  },
);

export const errorMessage = (error) => error.response?.data?.message || "Serveri nuk po përgjigjet.";
export default api;
