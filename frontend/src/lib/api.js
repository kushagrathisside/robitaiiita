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
  // withCredentials: true sends the httponly refresh-token cookie on every
  // request to the same origin (needed for /api/auth/refresh and /api/auth/logout).
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (_accessToken) {
    config.headers.Authorization = `Bearer ${_accessToken}`;
  }
  return config;
});

// ── Token auto-refresh ────────────────────────────────────────────────────────
// On 401, attempt one silent refresh. Queue concurrent requests so only one
// refresh call is made. If refresh fails, fire auth:expired and reject all.

let _isRefreshing = false;
let _refreshQueue = [];   // [{resolve, reject}]

function _drainQueue(token) {
  _refreshQueue.forEach(({ resolve }) => resolve(token));
  _refreshQueue = [];
}

function _failQueue(err) {
  _refreshQueue.forEach(({ reject }) => reject(err));
  _refreshQueue = [];
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;

    // Don't retry the refresh call itself — if it 401s, session is over
    if (original.url?.includes("/api/auth/refresh")) {
      clearAccessToken();
      window.dispatchEvent(new Event("auth:expired"));
      return Promise.reject(err);
    }

    if (err.response?.status !== 401 || original._retried) {
      return Promise.reject(err);
    }

    original._retried = true;

    if (!_isRefreshing) {
      _isRefreshing = true;
      api.post("/api/auth/refresh")
        .then(({ data }) => {
          setAccessToken(data.access_token);
          _drainQueue(data.access_token);
          _isRefreshing = false;
        })
        .catch((e) => {
          clearAccessToken();
          _failQueue(e);
          _isRefreshing = false;
          window.dispatchEvent(new Event("auth:expired"));
        });
    }

    return new Promise((resolve, reject) => {
      _refreshQueue.push({
        resolve: (token) => {
          original.headers.Authorization = `Bearer ${token}`;
          resolve(api(original));
        },
        reject,
      });
    });
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authApi = {
  login: (email, password) =>
    api.post("/api/auth/login", new URLSearchParams({ username: email, password }), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }),
  refresh: () => api.post("/api/auth/refresh"),
  logout: () => api.post("/api/auth/logout"),
  me: () => api.get("/api/auth/me"),
  changePassword: (currentPassword, newPassword) =>
    api.post("/api/auth/change-password", { current_password: currentPassword, new_password: newPassword }),
  forgotPassword: (email) =>
    api.post("/api/auth/forgot-password", { email }),
  resetPassword: (token, newPassword) =>
    api.post("/api/auth/reset-password", { token, new_password: newPassword }),
};

// ── Members ───────────────────────────────────────────────────────────────────

export const membersApi = {
  list: (params) => api.get("/api/members", { params }),
  invite: (data) => api.post("/api/members/invite", data),
  remove: (id) => api.delete(`/api/members/${id}`),
};

// ── Profile ───────────────────────────────────────────────────────────────────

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

// ── Publications ──────────────────────────────────────────────────────────────

export const publicationsApi = {
  list: (userId) => api.get("/api/publications", { params: { user_id: userId } }),
  create: (data) => api.post("/api/publications", data),
  update: (id, data) => api.patch(`/api/publications/${id}`, data),
  delete: (id) => api.delete(`/api/publications/${id}`),
};

// ── Achievements ──────────────────────────────────────────────────────────────

export const achievementsApi = {
  list: (userId) => api.get("/api/achievements", { params: { user_id: userId } }),
  create: (data) => api.post("/api/achievements", data),
  update: (id, data) => api.patch(`/api/achievements/${id}`, data),
  delete: (id) => api.delete(`/api/achievements/${id}`),
};

// ── Projects ──────────────────────────────────────────────────────────────────

export const projectsApi = {
  list: (groupId) => api.get("/api/projects", { params: { research_group_id: groupId } }),
  create: (data) => api.post("/api/projects", data),
  update: (id, data) => api.patch(`/api/projects/${id}`, data),
  delete: (id) => api.delete(`/api/projects/${id}`),
  addMember: (projectId, userId) => api.post(`/api/projects/${projectId}/members/${userId}`),
  removeMember: (projectId, userId) => api.delete(`/api/projects/${projectId}/members/${userId}`),
};

// ── Group Updates ─────────────────────────────────────────────────────────────

export const groupUpdatesApi = {
  list: (groupId) => api.get("/api/group-updates", { params: { research_group_id: groupId } }),
  create: (data) => api.post("/api/group-updates", data),
  update: (id, data) => api.patch(`/api/group-updates/${id}`, data),
};

// ── Page Content ──────────────────────────────────────────────────────────────

export const pageContentApi = {
  list: (section) => api.get("/api/page-content", { params: section ? { section } : {} }),
  get: (slug) => api.get(`/api/page-content/${slug}`),
  update: (slug, data) => api.patch(`/api/page-content/${slug}`, data),
};

// ── Admin ─────────────────────────────────────────────────────────────────────

export const adminApi = {
  listUsers: (params) => api.get("/api/admin/users", { params }),
  createUser: (data) => api.post("/api/admin/users", data),
  updateUser: (id, data) => api.patch(`/api/admin/users/${id}`, data),
  // Password sent in request body (not query param) for security
  resetPassword: (id, newPassword) =>
    api.post(`/api/admin/users/${id}/reset-password`, { new_password: newPassword }),
};

// ── Avatar URL ────────────────────────────────────────────────────────────────

/**
 * Resolve an avatar_path (relative storage key) to a URL.
 * For local storage it uses the auth-gated /api/files/ endpoint.
 */
export function avatarUrl(avatarPath) {
  if (!avatarPath) return null;
  const key = avatarPath.replace(/^\/+/, "");
  return `${BASE_URL}/api/files/${key}`;
}

// ── Resource download ─────────────────────────────────────────────────────────

/**
 * Download a resource. The backend returns {url, filename, local}.
 * - local=true  → url is /api/files/... (auth-gated, fetched via Axios)
 * - local=false → url is an S3 presigned URL (opened directly by the browser)
 */
export async function downloadResource(resourceId, fallbackTitle = "file") {
  const { data } = await api.get(`/api/resources/${resourceId}/download`);
  const { url, filename, local } = data;
  if (local) {
    // Fetch through Axios so the Authorization header is sent
    const fileRes = await api.get(url, { responseType: "blob" });
    const blobUrl = URL.createObjectURL(new Blob([fileRes.data]));
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename || fallbackTitle;
    a.click();
    URL.revokeObjectURL(blobUrl);
  } else {
    // S3 presigned URL — let the browser handle it natively
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || fallbackTitle;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.click();
  }
}

// ── Resources ─────────────────────────────────────────────────────────────────

export const resourcesApi = {
  list: (params) => api.get("/api/resources", { params }),
  upload: (formData, { onProgress, signal } = {}) =>
    api.post("/api/resources", formData, {
      onUploadProgress: onProgress
        ? (e) => onProgress(e.total ? Math.round((e.loaded * 100) / e.total) : 0)
        : undefined,
      signal,
    }),
  download: downloadResource,   // convenience re-export
  delete: (id) => api.delete(`/api/resources/${id}`),
};

// ── Research Groups ───────────────────────────────────────────────────────────

export const researchGroupsApi = {
  list: () => api.get("/api/research-groups"),
  get: (id) => api.get(`/api/research-groups/${id}`),
  update: (id, data) => api.patch(`/api/research-groups/${id}`, data),
};

// ── Notices ───────────────────────────────────────────────────────────────────

export const noticesApi = {
  list: (params) => api.get("/api/notices", { params }),
  create: (data) => api.post("/api/notices", data),
  update: (id, data) => api.patch(`/api/notices/${id}`, data),
  delete: (id) => api.delete(`/api/notices/${id}`),
  markRead: (id) => api.post(`/api/notices/${id}/read`),
  markUnread: (id) => api.delete(`/api/notices/${id}/read`),
};

// ── News ──────────────────────────────────────────────────────────────────────

export const newsApi = {
  list: (params) => api.get("/api/news", { params }),
  get: (id) => api.get(`/api/news/${id}`),
  create: (data) => api.post("/api/news", data),
  update: (id, data) => api.patch(`/api/news/${id}`, data),
  delete: (id) => api.delete(`/api/news/${id}`),
};

// ── Events ────────────────────────────────────────────────────────────────────

export const eventsApi = {
  list: (params) => api.get("/api/events", { params }),
  create: (data) => api.post("/api/events", data),
  update: (id, data) => api.patch(`/api/events/${id}`, data),
  delete: (id) => api.delete(`/api/events/${id}`),
};

// ── Search ────────────────────────────────────────────────────────────────────

export const searchApi = {
  search: (q, types) => api.get("/api/search", { params: { q, types } }),
};

// ── Assets ────────────────────────────────────────────────────────────────────

export const assetApi = {
  list: (params) => api.get("/api/assets", { params }),
  get: (id) => api.get(`/api/assets/${id}`),
  create: (data) => api.post("/api/assets", data),
  update: (id, data) => api.patch(`/api/assets/${id}`, data),
  delete: (id) => api.delete(`/api/assets/${id}`),
};

// ── Documents ─────────────────────────────────────────────────────────────────

export const documentApi = {
  list: (params) => api.get("/api/documents", { params }),
  upload: (formData) => api.post("/api/documents", formData),
  download: async (id, title = "document") => {
    const { data } = await api.get(`/api/documents/${id}/download`);
    const { url, filename, local } = data;
    if (local) {
      const fileRes = await api.get(url, { responseType: "blob" });
      const blobUrl = URL.createObjectURL(new Blob([fileRes.data]));
      const a = document.createElement("a");
      a.href = blobUrl; a.download = filename || title; a.click();
      URL.revokeObjectURL(blobUrl);
    } else {
      const a = document.createElement("a");
      a.href = url; a.download = filename || title; a.target = "_blank"; a.rel = "noreferrer"; a.click();
    }
  },
  delete: (id) => api.delete(`/api/documents/${id}`),
};

// ── Hot Topics ────────────────────────────────────────────────────────────────

export const hotTopicsApi = {
  list: (params) => api.get("/api/hot-topics", { params }),
  get: (id) => api.get(`/api/hot-topics/${id}`),
  create: (data) => api.post("/api/hot-topics", data),
  update: (id, data) => api.patch(`/api/hot-topics/${id}`, data),
  delete: (id) => api.delete(`/api/hot-topics/${id}`),
  react: (id, reactionType) => api.post(`/api/hot-topics/${id}/react`, { reaction_type: reactionType }),
  listComments: (id) => api.get(`/api/hot-topics/${id}/comments`),
  addComment: (id, body) => api.post(`/api/hot-topics/${id}/comments`, { body }),
  deleteComment: (topicId, commentId) => api.delete(`/api/hot-topics/${topicId}/comments/${commentId}`),
};

// ── Public (no auth) ──────────────────────────────────────────────────────────

export const publicApi = {
  mentors: () => api.get("/api/public/mentors"),
  committee: () => api.get("/api/public/committee"),
  contact: (data) => api.post("/api/public/contact", data),
};

export default api;
