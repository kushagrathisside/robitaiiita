// Fixed left sidebar for portal pages with navigation and user info.
import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, BookOpen, FolderGit2, FlaskConical,
  Users, Bell, User, Settings, LogOut, Bot, ChevronLeft, ChevronRight,
  ShieldCheck, Search, FileText, Newspaper, Package, FileArchive, Flame,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { noticesApi, searchApi, avatarUrl } from "../../lib/api";
import Avatar from "../ui/Avatar";
import { useToast } from "../ui/Toast";

const CONTENT_EDIT_ROLES = ["CIR Head", "Admin"];

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/portal/dashboard" },
  { label: "Resource Hub", icon: BookOpen, path: "/portal/resources" },
  { label: "My Repository", icon: FolderGit2, path: "/portal/repository" },
  { label: "Research Group", icon: FlaskConical, path: "/portal/research-group" },
  { label: "People Directory", icon: Users, path: "/portal/people" },
  { label: "Notice Board", icon: Bell, path: "/portal/notices", badge: "notices" },
  { label: "Hot Topics", icon: Flame, path: "/portal/hot-topics" },
  { label: "Asset Registry", icon: Package, path: "/portal/assets" },
  { label: "Document Registry", icon: FileArchive, path: "/portal/documents" },
];

const bottomItems = [
  { label: "My Profile", icon: User, path: "/portal/profile" },
  { label: "Settings", icon: Settings, path: "/portal/settings" },
];

function SidebarNavLink({ label, icon: Icon, path, badge, active, collapsed, unreadCount }) {
  return (
    <Link
      to={path}
      title={collapsed ? label : undefined}
      className={`
        flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150
        ${active
          ? "bg-accent/10 text-accent border-l-2 border-accent ml-0 pl-[10px]"
          : "text-muted hover:text-light hover:bg-white/5"
        }
      `}
    >
      <Icon size={17} className="flex-shrink-0" />
      {!collapsed && <span className="flex-1 truncate">{label}</span>}
      {!collapsed && badge === "notices" && unreadCount > 0 && (
        <span className="bg-accent text-primary text-[10px] font-bold px-1.5 py-0.5 rounded-full">
          {unreadCount}
        </span>
      )}
    </Link>
  );
}

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const addToast = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  // Fetch live unread notice count
  useEffect(() => {
    if (!user) return;
    noticesApi.list({ limit: 100 })
      .then((r) => setUnreadCount(r.data.filter((n) => !n.is_read).length))
      .catch(() => {});
  }, [user]);

  // Debounced search
  useEffect(() => {
    if (searchQ.length < 2) { queueMicrotask(() => { setSearchResults([]); setSearchOpen(false); }); return; }
    const t = setTimeout(async () => {
      try {
        const res = await searchApi.search(searchQ);
        setSearchResults(res.data);
        setSearchOpen(true);
      } catch { setSearchResults([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [searchQ]);

  useEffect(() => {
    const h = (e) => { if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const TYPE_ICON = { member: Users, resource: FileText, notice: Bell, news: Newspaper };

  const showAdmin = CONTENT_EDIT_ROLES.includes(user?.role);

  const handleLogout = () => {
    logout();
    navigate("/");
    addToast("You've been logged out.", "info");
  };

  const isActive = (path) => location.pathname === path;

  return (
    <aside
      className={`
        fixed left-0 top-0 bottom-0 bg-surface border-r border-border
        flex flex-col z-30 transition-all duration-300
        ${collapsed ? "w-16" : "w-60"}
      `}
    >
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 h-16 border-b border-border flex-shrink-0">
        <div className="w-8 h-8 bg-accent/10 border border-accent/30 rounded-lg flex items-center justify-center flex-shrink-0">
          <Bot size={16} className="text-accent" />
        </div>
        {!collapsed && (
          <span className="font-heading font-bold text-light text-sm truncate">IIIT-A Robotics</span>
        )}
      </div>

      {/* User info */}
      {!collapsed && user && (
        <div className="px-4 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} image={avatarUrl(user.avatar_path)} size="sm" role={user.role} />
            <div className="min-w-0">
              <p className="text-light text-sm font-medium truncate">{user.name}</p>
              <p className="text-muted text-xs truncate">{user.role}</p>
            </div>
          </div>
        </div>
      )}

      {/* Search bar */}
      {!collapsed && (
        <div ref={searchRef} className="px-3 py-2 border-b border-border relative">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              onFocus={() => searchQ.length >= 2 && setSearchOpen(true)}
              placeholder="Search…"
              className="w-full bg-primary border border-border rounded-lg pl-7 pr-3 py-1.5 text-xs text-light focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          {searchOpen && searchResults.length > 0 && (
            <div className="absolute left-3 right-3 top-full mt-1 bg-surface border border-border rounded-xl shadow-2xl z-50 overflow-hidden">
              {searchResults.map((r) => {
                const Icon = TYPE_ICON[r.type] || FileText;
                return (
                  <Link key={r.id} to={r.url} onClick={() => { setSearchOpen(false); setSearchQ(""); }}
                    className="flex items-start gap-2.5 px-3 py-2.5 hover:bg-white/5 transition-colors">
                    <Icon size={13} className="text-accent flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-light text-xs font-medium truncate">{r.title}</p>
                      {r.subtitle && <p className="text-muted text-[11px] truncate">{r.subtitle}</p>}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
          {searchOpen && searchResults.length === 0 && searchQ.length >= 2 && (
            <div className="absolute left-3 right-3 top-full mt-1 bg-surface border border-border rounded-xl shadow-2xl z-50 px-3 py-3">
              <p className="text-muted text-xs">No results for "{searchQ}"</p>
            </div>
          )}
        </div>
      )}

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto py-3">
        <div className="flex flex-col gap-0.5 px-2">
          {navItems.map((item) => (
            <SidebarNavLink key={item.path} {...item}
              active={isActive(item.path)} collapsed={collapsed} unreadCount={unreadCount} />
          ))}
        </div>

        <div className="border-t border-border mt-3 pt-3 px-2 flex flex-col gap-0.5">
          {bottomItems.map((item) => (
            <SidebarNavLink key={item.path} {...item}
              active={isActive(item.path)} collapsed={collapsed} unreadCount={unreadCount} />
          ))}
          {showAdmin && (
            <SidebarNavLink label="Admin Panel" icon={ShieldCheck} path="/portal/admin"
              active={isActive("/portal/admin")} collapsed={collapsed} unreadCount={unreadCount} />
          )}
        </div>
      </nav>

      {/* Bottom: collapse toggle + logout */}
      <div className="border-t border-border p-2 flex flex-col gap-1">
        <button
          onClick={() => setCollapsed((p) => !p)}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-muted hover:text-light hover:bg-white/5 transition-colors text-sm w-full"
          title={collapsed ? "Expand" : "Collapse"}
        >
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          {!collapsed && <span>Collapse</span>}
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors text-sm w-full"
          title={collapsed ? "Logout" : undefined}
        >
          <LogOut size={17} className="flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
