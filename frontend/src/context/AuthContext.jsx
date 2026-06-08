// Auth context — calls real API when VITE_API_URL is set, falls back to mock in offline dev.
import { createContext, useContext, useState, useEffect } from "react";
import { authApi, setAccessToken, clearAccessToken } from "../lib/api";

const USE_MOCK = !import.meta.env.VITE_API_URL;

const MOCK_USER = {
  id: "u001",
  name: "Kushagra Srivastava",
  email: "kushagra@iiita.ac.in",
  role: "Research Group Lead",
  batch: "2023",
  program: "M.Tech Robotics and Machine Intelligence",
  researchGroup: "Human-Robot Interaction",
  researchGroupId: "rg001",
  research_group_id: "rg001",
  joined_date: "2023-08-01T00:00:00",
  avatar: null,
  avatar_path: null,
  bio: null,
  skills: [],
  github_url: null,
  linkedin_url: null,
  portfolio_url: null,
  publications: [],
  achievements: [],
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Listen for token expiry from the API interceptor
  useEffect(() => {
    const handler = () => { setUser(null); };
    window.addEventListener("auth:expired", handler);
    return () => window.removeEventListener("auth:expired", handler);
  }, []);

  const login = async (email, password) => {
    setError(null);
    setLoading(true);
    try {
      if (USE_MOCK) {
        // Offline dev mode — skip the API call entirely
        setUser(MOCK_USER);
        return;
      }
      const { data } = await authApi.login(email, password);
      setAccessToken(data.access_token);
      const { data: me } = await authApi.me();
      setUser(me);
    } catch (err) {
      const msg = err.response?.data?.detail || "Login failed. Check your credentials.";
      setError(msg);
      throw new Error(msg, { cause: err });
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    // Revoke the server-side refresh token (fire-and-forget; don't block UI)
    authApi.logout().catch(() => {});
    clearAccessToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, isAuthenticated: !!user, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- hook lives alongside its provider
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export default AuthContext;
