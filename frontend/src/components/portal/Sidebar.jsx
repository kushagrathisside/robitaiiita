// Fixed left sidebar for portal pages with navigation and user info.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, BookOpen, FolderGit2, FlaskConical,
  Users, Bell, User, Settings, LogOut, Bot, ChevronLeft, ChevronRight
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { notices } from "../../data/notices";
import Avatar from "../ui/Avatar";
import { useToast } from "../ui/Toast";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/portal/dashboard" },
  { label: "Resource Hub", icon: BookOpen, path: "/portal/resources" },
  { label: "My Repository", icon: FolderGit2, path: "/portal/repository" },
  { label: "Research Group", icon: FlaskConical, path: "/portal/research-group" },
  { label: "People Directory", icon: Users, path: "/portal/people" },
  { label: "Notice Board", icon: Bell, path: "/portal/notices" },
];

const bottomItems = [
  { label: "My Profile", icon: User, path: "/portal/profile" },
  { label: "Settings", icon: Settings, path: "/portal/settings" },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const addToast = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const unreadCount = notices.filter((n) => !n.read).length;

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
          <span className="font-heading font-bold text-light text-sm truncate">
            IIIT-A Robotics
          </span>
        )}
      </div>

      {/* User info */}
      {!collapsed && user && (
        <div className="px-4 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} size="sm" role={user.role} />
            <div className="min-w-0">
              <p className="text-light text-sm font-medium truncate">{user.name}</p>
              <p className="text-muted text-xs truncate">{user.role}</p>
            </div>
          </div>
        </div>
      )}

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto py-3">
        <div className="flex flex-col gap-0.5 px-2">
          {navItems.map(({ label, icon: Icon, path }) => {
            const active = isActive(path);
            return (
              <Link
                key={path}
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
                {!collapsed && (
                  <span className="flex-1 truncate">{label}</span>
                )}
                {!collapsed && label === "Notice Board" && unreadCount > 0 && (
                  <span className="bg-accent text-primary text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        <div className="border-t border-border mt-3 pt-3 px-2 flex flex-col gap-0.5">
          {bottomItems.map(({ label, icon: Icon, path }) => {
            const active = isActive(path);
            return (
              <Link
                key={path}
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
                {!collapsed && <span>{label}</span>}
              </Link>
            );
          })}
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
