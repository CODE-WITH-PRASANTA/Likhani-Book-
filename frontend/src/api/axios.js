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

// Public GET cache + in-flight request deduplication
const CACHEABLE_PREFIXES = [
  "/books",
  "/book-posting",
  "/articles",
  "/categories",
  "/reviews",
  "/testimonials",
  "/gallery",
];
const PUBLIC_CACHE_TTL_MS = 5 * 60 * 1000;
const getMemoryCache = new Map();
const inFlightRequests = new Map();

const isCacheableGet = (url = "", config = {}) => {
  if (config.cache === false || config.params?.edit || config.params?.preview) return false;
  const cleanUrl = String(url).split("?")[0];
  return CACHEABLE_PREFIXES.some((prefix) => cleanUrl === prefix || cleanUrl.startsWith(`${prefix}/`));
};

const buildCacheKey = (url = "", params) => {
  if (!params || typeof params !== "object") return String(url);
  const sorted = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .map((k) => `${k}=${String(params[k])}`)
    .join("&");
  return sorted ? `${url}?${sorted}` : String(url);
};

export const clearApiCache = () => {
  getMemoryCache.clear();
};

const rawGet = API.get.bind(API);
API.get = (url, config = {}) => {
  if (!isCacheableGet(url, config)) {
    return rawGet(url, config);
  }

  const key = buildCacheKey(url, config.params);
  const cached = getMemoryCache.get(key);
  if (cached && Date.now() - cached.ts < PUBLIC_CACHE_TTL_MS && config.force !== true) {
    return Promise.resolve({ data: cached.data, status: 200, cached: true });
  }

  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const reqPromise = rawGet(url, config)
    .then((res) => {
      if (res?.status >= 200 && res?.status < 300 && res.data !== undefined) {
        getMemoryCache.set(key, { ts: Date.now(), data: res.data });
      }
      return res;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, reqPromise);
  return reqPromise;
};

// Clear cached public GETs after any mutation so writes reflect immediately
API.interceptors.response.use((res) => {
  const method = String(res?.config?.method || "").toLowerCase();
  if (method && method !== "get") {
    clearApiCache();
  }
  return res;
});

export default API;
