// Reusable page hero section with title, subtitle, and breadcrumb.
import { Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

export function PageHero({ title, subtitle, crumbs = [] }) {
  return (
    <section className="bg-primary bg-grid-pattern border-b border-border pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted mb-6">
          <Link to="/" className="hover:text-accent transition-colors flex items-center gap-1">
            <Home size={13} />
            <span>Home</span>
          </Link>
          {crumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-2">
              <ChevronRight size={13} />
              {crumb.path ? (
                <Link to={crumb.path} className="hover:text-accent transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-light">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        {/* Title */}
        <div className="flex items-center gap-4">
          <div className="w-1.5 h-12 bg-accent rounded-full flex-shrink-0" />
          <div>
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-light">{title}</h1>
            {subtitle && <p className="text-muted text-lg mt-2 max-w-2xl">{subtitle}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

export default PageHero;
