// Portal layout: sidebar + top bar + scrollable main content area.
import { useEffect } from "react";
import { Navigate, useLocation, Outlet } from "react-router-dom";
import { Bell } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { notices } from "../../data/notices";
import { Sidebar } from "./Sidebar";
import Avatar from "../ui/Avatar";

const routeTitles = {
  "/portal/dashboard": "Dashboard",
  "/portal/resources": "Resource Hub",
  "/portal/repository": "My Repository",
  "/portal/research-group": "Research Group Space",
  "/portal/people": "People Directory",
  "/portal/notices": "Notice Board",
  "/portal/profile": "My Profile",
  "/portal/settings": "Settings",
};

export function PortalLayout() {
  const { isAuthenticated, user } = useAuth();
  const { pathname } = useLocation();
  const unreadCount = notices.filter((n) => !n.read).length;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const pageTitle = routeTitles[pathname] || "Portal";

  return (
    <div className="min-h-screen bg-primary flex">
      <Sidebar />
      <div className="flex-1 ml-60 flex flex-col min-h-screen transition-all duration-300">
        {/* Top bar */}
        <header className="h-16 bg-surface border-b border-border flex items-center justify-between px-6 sticky top-0 z-20">
          <h1 className="font-heading font-bold text-light text-xl">{pageTitle}</h1>
          <div className="flex items-center gap-4">
            <button className="relative text-muted hover:text-light transition-colors">
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent text-primary text-[9px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            <Avatar name={user?.name || ""} size="sm" role={user?.role} />
          </div>
        </header>

        <main className="flex-1 p-6 page-fade-in"><Outlet /></main>
      </div>
    </div>
  );
}

export default PortalLayout;
