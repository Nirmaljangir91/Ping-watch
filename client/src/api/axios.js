import axios from "axios";

const clientBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";

const normalizedBaseUrl = clientBaseUrl.endsWith("/")
  ? `${clientBaseUrl}api`
  : `${clientBaseUrl}/api`;

const api = axios.create({
  baseURL: normalizedBaseUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Separate client prevents refresh requests from
// triggering the same response interceptor.
const refreshClient = axios.create({
  baseURL: normalizedBaseUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let accessToken = null;
let refreshPromise = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const clearAccessToken = () => {
  accessToken = null;
};

export const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post("/refresh")
      .then((response) => {
        const newToken = response.data?.data?.accessToken;

        if (!newToken) {
          throw new Error("Access token missing in refresh response");
        }

        setAccessToken(newToken);
        return response.data?.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

// Request interceptor
api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("/refresh") ||
      originalRequest.url?.includes("/log") ||
      originalRequest.url?.includes("/reg")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      // Share one refresh request between simultaneous 401s.
      const data = await refreshAccessToken();
      const newToken = data.accessToken;

      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      clearAccessToken();
      window.dispatchEvent(new Event("auth:session-expired"));

      return Promise.reject(refreshError);
    }
  },
);

export default api;
