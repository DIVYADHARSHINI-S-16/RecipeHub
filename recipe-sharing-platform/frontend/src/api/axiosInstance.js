import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => {
    if (typeof response.data === "string" && response.data.toLowerCase().includes("<!doctype html>")) {
      const err = new Error("API returned HTML instead of JSON");
      err.friendlyMessage =
        "Backend API route was not reached (received HTML). Check your Vercel Root Directory or VITE_API_BASE_URL setting.";
      return Promise.reject(err);
    }
    return response;
  },
  (error) => {
    if (error.code === "ECONNABORTED") {
      error.friendlyMessage = "Server took too long to respond. Please try again.";
    } else if (!error.response) {
      error.friendlyMessage = "Unable to reach the server. Please check your connection or try again.";
    }

    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
