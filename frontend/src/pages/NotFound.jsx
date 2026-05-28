// 404 page.
import { Link } from "react-router-dom";
import { Home } from "lucide-react";

export function NotFound() {
  return (
    <div className="min-h-screen bg-primary flex items-center justify-center text-center px-4">
      <div>
        <p className="text-8xl font-heading font-bold text-accent mb-4">404</p>
        <h1 className="text-2xl font-heading font-semibold text-light mb-3">Page not found</h1>
        <p className="text-muted mb-8 max-w-sm mx-auto">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-accent text-primary font-semibold px-6 py-3 rounded-lg hover:bg-accent/90 shadow-teal-glow transition-all"
        >
          <Home size={16} /> Back to Home
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
