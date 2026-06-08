// Fixed top navigation bar with dropdowns, login modal, and user avatar menu.
import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bot, Menu, X, ChevronDown, User, FolderGit2, FlaskConical,
  LayoutDashboard, Bell, Settings, LogOut, ExternalLink
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { navLinks } from "../../data/navLinks";
import Modal from "../ui/Modal";
import Avatar from "../ui/Avatar";
import { useToast } from "../ui/Toast";

function LoginModal({ isOpen, onClose }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const addToast = useToast();
  const [view, setView] = useState("login"); // "login" | "forgot" | "sent"
  const [form, setForm] = useState({ email: "", password: "" });
  const [forgotEmail, setForgotEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const reset = () => { setView("login"); setErr(""); setForm({ email: "", password: "" }); };

  const handleClose = () => { reset(); onClose(); };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      handleClose();
      navigate("/portal/dashboard");
      addToast("Welcome back! You're now logged in.", "success");
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { authApi } = await import("../../lib/api");
      await authApi.forgotPassword(forgotEmail);
      setView("sent");
    } catch {
      // Always show sent — don't reveal whether email exists
      setView("sent");
    } finally {
      setLoading(false);
    }
  };

  const inp = "w-full bg-primary border border-border rounded-lg px-4 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={view === "forgot" ? "Reset Password" : view === "sent" ? "Check Your Email" : "Member Login"}>
      {view === "login" && (
        <>
          <p className="text-muted text-sm mb-6">Access restricted to IIIT-A Robita members</p>
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm text-muted mb-1.5">Email Address</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="yourname@iiita.ac.in" className={inp} required />
            </div>
            <div>
              <label className="block text-sm text-muted mb-1.5">Password</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••" className={inp} required />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-accent text-primary font-semibold py-2.5 rounded-lg hover:bg-accent/90 transition-colors shadow-teal-glow mt-2 disabled:opacity-60">
              {loading ? "Logging in…" : "Login"}
            </button>
            {err && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{err}</p>}
            <button type="button" onClick={() => { setErr(""); setView("forgot"); }}
              className="text-accent text-xs text-center hover:underline">
              Forgot password?
            </button>
          </form>
        </>
      )}

      {view === "forgot" && (
        <>
          <p className="text-muted text-sm mb-6">
            Enter your email and we'll send a reset link. Only works for local Robita accounts.
          </p>
          <form onSubmit={handleForgot} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm text-muted mb-1.5">Email Address</label>
              <input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="yourname@iiita.ac.in" className={inp} required />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-accent text-primary font-semibold py-2.5 rounded-lg hover:bg-accent/90 transition-colors shadow-teal-glow disabled:opacity-60">
              {loading ? "Sending…" : "Send Reset Link"}
            </button>
            <button type="button" onClick={reset} className="text-muted text-xs text-center hover:text-light">
              ← Back to login
            </button>
          </form>
        </>
      )}

      {view === "sent" && (
        <div className="text-center py-4 space-y-4">
          <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center mx-auto">
            <span className="text-2xl">✉️</span>
          </div>
          <p className="text-light font-semibold">Check your inbox</p>
          <p className="text-muted text-sm">
            If an account with that email exists, a reset link has been sent. It expires in 1 hour.
          </p>
          <button onClick={reset} className="text-accent text-sm hover:underline">
            Back to login
          </button>
        </div>
      )}
    </Modal>
  );
}

function DropdownMenu({ items, isOpen }) {
  if (!isOpen) return null;
  return (
    <div className="absolute top-full left-0 mt-1 bg-surface border border-border rounded-xl shadow-2xl py-1.5 min-w-[220px] z-50 animate-[fadeIn_0.15s_ease-out]">
      {items.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          className="block px-4 py-2.5 text-sm text-muted hover:text-light hover:bg-white/5 transition-colors"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}

function UserDropdown({ user, onClose, onLogout, unreadCount = 0 }) {
  const navigate = useNavigate();

  const items = [
    { label: "My Profile", icon: User, path: "/portal/profile" },
    { label: "My Repository", icon: FolderGit2, path: "/portal/repository" },
    { label: "My Research Group", icon: FlaskConical, path: "/portal/research-group" },
    { label: "Dashboard", icon: LayoutDashboard, path: "/portal/dashboard" },
  ];

  return (
    <div className="absolute top-full right-0 mt-1 bg-surface border border-border rounded-xl shadow-2xl py-2 min-w-[240px] z-50 animate-[fadeIn_0.15s_ease-out]">
      <div className="px-4 py-3 border-b border-border">
        <p className="text-light text-sm font-semibold">{user.name}</p>
        <p className="text-muted text-xs mt-0.5">{user.role}</p>
      </div>
      <div className="py-1">
        {items.map(({ label, icon: Icon, path }) => (
          <button
            key={path}
            onClick={() => { navigate(path); onClose(); }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-muted hover:text-light hover:bg-white/5 transition-colors"
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
        <button
          onClick={() => { navigate("/portal/notices"); onClose(); }}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-muted hover:text-light hover:bg-white/5 transition-colors"
        >
          <Bell size={15} />
          Notifications
          {unreadCount > 0 && (
            <span className="ml-auto bg-accent text-primary text-xs font-bold px-1.5 py-0.5 rounded-full">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
      <div className="border-t border-border py-1">
        <button
          onClick={() => { navigate("/portal/settings"); onClose(); }}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-muted hover:text-light hover:bg-white/5 transition-colors"
        >
          <Settings size={15} />
          Settings
        </button>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
        >
          <LogOut size={15} />
          Logout
        </button>
      </div>
    </div>
  );
}

export function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const addToast = useToast();
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    queueMicrotask(() => {
      setMobileOpen(false);
      setOpenDropdown(null);
      setUserMenuOpen(false);
    });
  }, [location]);

  // Fetch live unread count when logged in
  useEffect(() => {
    if (!isAuthenticated) { queueMicrotask(() => setUnreadCount(0)); return; }
    import("../../lib/api").then(({ noticesApi }) => {
      noticesApi.list({ limit: 100 })
        .then((r) => setUnreadCount(r.data.filter((n) => !n.is_read).length))
        .catch(() => {});
    });
  }, [isAuthenticated]);

  useEffect(() => {
    const handleClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate("/");
    addToast("You've been logged out.", "info");
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-40 bg-primary/95 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
              <div className="w-8 h-8 bg-accent/10 border border-accent/30 rounded-lg flex items-center justify-center">
                <Bot size={18} className="text-accent" />
              </div>
              <span className="font-heading font-bold text-light text-lg leading-tight">
                IIIT-A<span className="text-accent"> Robotics</span>
              </span>
            </Link>

            {/* Desktop nav */}
            <div ref={navRef} className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                if (link.dropdown) {
                  const isDropOpen = openDropdown === link.label;
                  const isDropActive = link.dropdown.some((d) => isActive(d.path));
                  return (
                    // Mouse events on the container so the dropdown stays open
                    // as the cursor moves from the button into the menu.
                    <div
                      key={link.label}
                      className="relative"
                      onMouseEnter={() => setOpenDropdown(link.label)}
                      onMouseLeave={() => setOpenDropdown(null)}
                    >
                      <button
                        className={`flex items-center gap-1 px-3 py-2 text-sm rounded-md transition-colors
                          ${isDropActive ? "text-accent" : "text-muted hover:text-light"}`}
                      >
                        {link.label}
                        <ChevronDown
                          size={14}
                          className={`transition-transform duration-200 ${isDropOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      <div className="absolute top-full left-0 pt-1">
                        <DropdownMenu items={link.dropdown} isOpen={isDropOpen} />
                      </div>
                    </div>
                  );
                }

                if (link.external) {
                  return (
                    <a
                      key={link.path}
                      href={link.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 px-3 py-2 text-sm rounded-md transition-colors text-muted hover:text-light"
                    >
                      {link.label}
                      <ExternalLink size={11} />
                    </a>
                  );
                }

                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`relative flex items-center gap-1.5 px-3 py-2 text-sm rounded-md transition-colors
                      ${isActive(link.path)
                        ? "text-accent"
                        : "text-muted hover:text-light"
                      }`}
                  >
                    {link.label}
                    {link.isNew && (
                      <span className="bg-accent text-primary text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        NEW
                      </span>
                    )}
                    {isActive(link.path) && (
                      <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-accent rounded-full" />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-3">
              {!isAuthenticated ? (
                <button
                  onClick={() => setLoginOpen(true)}
                  className="hidden sm:flex items-center gap-2 border border-accent text-accent px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-accent/10 transition-colors"
                >
                  Member Login
                </button>
              ) : (
                <div ref={userMenuRef} className="relative">
                  <button
                    onClick={() => setUserMenuOpen((p) => !p)}
                    className="flex items-center gap-2"
                  >
                    <Avatar name={user.name} size="sm" role={user.role} />
                  </button>
                  {userMenuOpen && (
                    <UserDropdown
                      user={user}
                      unreadCount={unreadCount}
                      onClose={() => setUserMenuOpen(false)}
                      onLogout={handleLogout}
                    />
                  )}
                </div>
              )}

              {/* Mobile menu toggle */}
              <button
                onClick={() => setMobileOpen((p) => !p)}
                className="lg:hidden text-muted hover:text-light transition-colors"
              >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-surface border-t border-border px-4 py-4 flex flex-col gap-1 animate-[fadeIn_0.2s_ease-out]">
            {!isAuthenticated && (
              <button
                onClick={() => { setLoginOpen(true); setMobileOpen(false); }}
                className="flex items-center gap-2 border border-accent text-accent px-4 py-2.5 rounded-lg text-sm font-medium mb-2"
              >
                Member Login
              </button>
            )}
            {navLinks.map((link) => {
              if (link.dropdown) {
                return (
                  <div key={link.label}>
                    <p className="text-muted text-xs uppercase tracking-wider px-3 pt-3 pb-1">
                      {link.label}
                    </p>
                    {link.dropdown.map((d) => (
                      <Link
                        key={d.path}
                        to={d.path}
                        className="block px-5 py-2 text-sm text-muted hover:text-light transition-colors"
                      >
                        {d.label}
                      </Link>
                    ))}
                  </div>
                );
              }
              if (link.external) {
                return (
                  <a
                    key={link.path}
                    href={link.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors text-muted hover:text-light"
                  >
                    {link.label}
                    <ExternalLink size={11} />
                  </a>
                );
              }
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors
                    ${isActive(link.path) ? "text-accent bg-accent/10" : "text-muted hover:text-light"}`}
                >
                  {link.label}
                  {link.isNew && (
                    <span className="bg-accent text-primary text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      NEW
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}

export default Navbar;
