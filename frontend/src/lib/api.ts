import axios from "axios";
import { useAuthStore } from "@/stores/authStore";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api",
});

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
    }
    const isFormData = typeof FormData !== "undefined" && config.data instanceof FormData;
    if (isFormData) {
      delete (config.headers as Record<string, string>)["Content-Type"];
    } else {
      (config.headers as Record<string, string>)["Content-Type"] = "application/json";
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
