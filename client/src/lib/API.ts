import axios from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { API_URL } from "./config.ts";

export const API = axios.create({
  baseURL: `${API_URL}/api`,
});

API.interceptors.request.use(
  (request: InternalAxiosRequestConfig) => {
    // Don't load forever on bad signal. Saving has no limit: it may still arrive.
    if (request.method === "get") request.timeout = 45_000;

    const token = localStorage.getItem("token");
    if (token) {
      request.headers.Authorization = `Bearer ${token}`;
    }

    return request;
  },
  () => Promise.reject(),
);

// An expired or invalid login goes back to the login page
API.interceptors.response.use(undefined, (error) => {
  const isLogin = error.config?.url?.includes("/auth/login");
  if (error.response?.status === 401 && !isLogin) {
    localStorage.removeItem("token");
    if (window.location.pathname !== "/login") {
      window.location.assign("/login");
    }
  }
  return Promise.reject(error);
});
