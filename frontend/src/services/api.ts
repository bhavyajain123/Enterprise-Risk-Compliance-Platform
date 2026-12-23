
import axios from "axios";
import { auth } from "../config/firebase";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 120000,
  withCredentials: true,
});

api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;

  if (user && user.emailVerified) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;

    localStorage.setItem("ercp_token", token);
  } else {
    config.headers.Authorization = undefined;
  }

  const organizationId = localStorage.getItem("ercp_organization_id");

  if (organizationId) {
    config.headers["X-Organization-Id"] = organizationId;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error.message ||
      "Something went wrong";

    return Promise.reject(
      Object.assign(new Error(message), { status: error?.response?.status })
    );
  }
);
