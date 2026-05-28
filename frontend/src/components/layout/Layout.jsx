// Public page wrapper: Navbar + scrolled-into-view main content + Footer.
import { useEffect } from "react";
import { useLocation, Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-primary">
      <Navbar />
      <main className="flex-1 pt-16 page-fade-in"><Outlet /></main>
      <Footer />
    </div>
  );
}

export default Layout;
