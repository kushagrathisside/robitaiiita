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
  changePassword: (currentPassword, newPassword) =>
    api.post("/api/auth/change-password", { current_password: currentPassword, new_password: newPassword }),
  forgotPassword: (email) =>
    api.post("/api/auth/forgot-password", { email }),
  resetPassword: (token, newPassword) =>
    api.post("/api/auth/reset-password", { token, new_password: newPassword }),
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
  getFacultyProfile: (userId) => api.get(`/api/profile/${userId}/faculty`),
  updateMyFacultyProfile: (data) => api.put("/api/profile/me/faculty", data),
  getAlumniProfile: (userId) => api.get(`/api/profile/${userId}/alumni`),
  updateMyAlumniProfile: (data) => api.put("/api/profile/me/alumni", data),
};

export const publicationsApi = {
  list: (userId) => api.get("/api/publications", { params: { user_id: userId } }),
  create: (data) => api.post("/api/publications", data),
  update: (id, data) => api.patch(`/api/publications/${id}`, data),
  delete: (id) => api.delete(`/api/publications/${id}`),
};

export const achievementsApi = {
  list: (userId) => api.get("/api/achievements", { params: { user_id: userId } }),
  create: (data) => api.post("/api/achievements", data),
  update: (id, data) => api.patch(`/api/achievements/${id}`, data),
  delete: (id) => api.delete(`/api/achievements/${id}`),
};

export const projectsApi = {
  list: (groupId) => api.get("/api/projects", { params: { research_group_id: groupId } }),
  create: (data) => api.post("/api/projects", data),
  update: (id, data) => api.patch(`/api/projects/${id}`, data),
  delete: (id) => api.delete(`/api/projects/${id}`),
  addMember: (projectId, userId) => api.post(`/api/projects/${projectId}/members/${userId}`),
  removeMember: (projectId, userId) => api.delete(`/api/projects/${projectId}/members/${userId}`),
};

export const groupUpdatesApi = {
  list: (groupId) => api.get("/api/group-updates", { params: { research_group_id: groupId } }),
  create: (data) => api.post("/api/group-updates", data),
  update: (id, data) => api.patch(`/api/group-updates/${id}`, data),
};

export const pageContentApi = {
  list: (section) => api.get("/api/page-content", { params: section ? { section } : {} }),
  get: (slug) => api.get(`/api/page-content/${slug}`),
  update: (slug, data) => api.patch(`/api/page-content/${slug}`, data),
};

export const adminApi = {
  listUsers: (params) => api.get("/api/admin/users", { params }),
  createUser: (data) => api.post("/api/admin/users", data),
  updateUser: (id, data) => api.patch(`/api/admin/users/${id}`, data),
  resetPassword: (id, newPassword) =>
    api.post(`/api/admin/users/${id}/reset-password`, null, { params: { new_password: newPassword } }),
};

/**
 * Resolve an avatar_path (relative storage key) to a URL.
 * For local storage it uses the auth-gated /api/files/ endpoint.
 */
export function avatarUrl(avatarPath) {
  if (!avatarPath) return null;
  const key = avatarPath.replace(/^\/+/, "");
  return `${BASE_URL}/api/files/${key}`;
}

export const researchGroupsApi = {
  list: () => api.get("/api/research-groups"),
  get: (id) => api.get(`/api/research-groups/${id}`),
  update: (id, data) => api.patch(`/api/research-groups/${id}`, data),
};

export const noticesApi = {
  list: (params) => api.get("/api/notices", { params }),
  create: (data) => api.post("/api/notices", data),
  update: (id, data) => api.patch(`/api/notices/${id}`, data),
  delete: (id) => api.delete(`/api/notices/${id}`),
  markRead: (id) => api.post(`/api/notices/${id}/read`),
  markUnread: (id) => api.delete(`/api/notices/${id}/read`),
};

export const resourcesApi = {
  list: (params) => api.get("/api/resources", { params }),
  // onProgress: (pct) => void — called with 0-100 as bytes are sent
  // signal: AbortSignal — pass controller.signal to enable cancel
  upload: (formData, { onProgress, signal } = {}) =>
    api.post("/api/resources", formData, {
      onUploadProgress: onProgress
        ? (e) => onProgress(e.total ? Math.round((e.loaded * 100) / e.total) : 0)
        : undefined,
      signal,
    }),
  download: (id) => api.get(`/api/resources/${id}/download`, { responseType: "blob" }),
  delete: (id) => api.delete(`/api/resources/${id}`),
};

export const newsApi = {
  list: (params) => api.get("/api/news", { params }),
  get: (id) => api.get(`/api/news/${id}`),
  create: (data) => api.post("/api/news", data),
  update: (id, data) => api.patch(`/api/news/${id}`, data),
  delete: (id) => api.delete(`/api/news/${id}`),
};

export const eventsApi = {
  list: (params) => api.get("/api/events", { params }),
  create: (data) => api.post("/api/events", data),
  update: (id, data) => api.patch(`/api/events/${id}`, data),
  delete: (id) => api.delete(`/api/events/${id}`),
};

export const searchApi = {
  search: (q, types) => api.get("/api/search", { params: { q, types } }),
};

export default api;
