import axios from "axios";

export const BASE_URL =
  import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, "")
    : "http://localhost:5000";

export const R2_PUBLIC_URL = (
  import.meta.env.VITE_R2_PUBLIC_URL ||
  "https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev"
).replace(/\/+$/, "");

export const IMG_URL = R2_PUBLIC_URL;

export const resolveMediaUrl = (rawPath, fallback = "") => {
  if (!rawPath || typeof rawPath !== "string") return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return trimmed;

  const localhostMatch = trimmed.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i);
  if (localhostMatch) {
    return `${R2_PUBLIC_URL}${localhostMatch[1]}`;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  return `${R2_PUBLIC_URL}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
};

const API = axios.create({
  baseURL: `${BASE_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Auto-attach JWT token if present in localStorage
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("lekhani_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default API;
