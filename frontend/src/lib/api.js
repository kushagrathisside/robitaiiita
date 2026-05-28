// Axios client — reads VITE_API_URL from env, attaches JWT from memory store.
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

let _accessToken = null;

export function setAccessToken(token) {
  _accessToken = token;
}

export function clearAccessToken() {
  _accessToken = null;
}

export function getAccessToken() {
  return _accessToken;
}

const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  if (_accessToken) {
    config.headers.Authorization = `Bearer ${_accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      clearAccessToken();
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (email, password) =>
    api.post("/api/auth/login", new URLSearchParams({ username: email, password }), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }),
  me: () => api.get("/api/auth/me"),
};

export const membersApi = {
  list: (params) => api.get("/api/members", { params }),
  invite: (data) => api.post("/api/members/invite", data),
  remove: (id) => api.delete(`/api/members/${id}`),
};

export const profileApi = {
  get: (userId) => api.get(`/api/profile/${userId}`),
  updateMe: (data) => api.patch("/api/profile/me", data),
  uploadAvatar: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return api.post("/api/profile/me/avatar", fd, { headers: { "Content-Type": "multipart/form-data" } });
  },
};

/**
 * Converts a backend avatar_path (absolute disk path like /data/uploads/avatars/u001.jpg)
 * to a URL served by the backend's /uploads static mount.
 */
export function avatarUrl(avatarPath, uploadDir = "/data/uploads") {
  if (!avatarPath) return null;
  const rel = avatarPath.replace(uploadDir, "").replace(/\\/g, "/");
  return `${BASE_URL}/uploads${rel}`;
}

export const researchGroupsApi = {
  list: () => api.get("/api/research-groups"),
  get: (id) => api.get(`/api/research-groups/${id}`),
};

export const noticesApi = {
  list: (params) => api.get("/api/notices", { params }),
  markRead: (id) => api.post(`/api/notices/${id}/read`),
};

export const resourcesApi = {
  list: (params) => api.get("/api/resources", { params }),
  upload: (formData) =>
    api.post("/api/resources", formData, { headers: { "Content-Type": "multipart/form-data" } }),
  download: (id) => api.get(`/api/resources/${id}/download`, { responseType: "blob" }),
};

export const newsApi = {
  list: (params) => api.get("/api/news", { params }),
  get: (id) => api.get(`/api/news/${id}`),
};

export default api;
