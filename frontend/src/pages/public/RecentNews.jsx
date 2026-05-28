// Recent News page — searchable list of news articles.
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search, Calendar, User } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
import { news } from "../../data/news";

const categoryVariant = {
  "Guest Lecture": "blue",
  Workshop: "teal",
  Competition: "amber",
  Announcement: "gray",
};

export function RecentNews() {
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () => news.filter((n) => n.title.toLowerCase().includes(search.toLowerCase())),
    [search]
  );

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Recent News"
        subtitle="Updates, announcements, and highlights from the Center for Intelligent Robotics."
        crumbs={[{ label: "Recent News" }]}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search */}
        <div className="relative mb-8">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search news..."
            className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-3 text-sm text-light focus:outline-none focus:border-accent transition-colors"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <Search size={40} className="text-muted mx-auto mb-4" />
            <p className="text-light font-semibold">No articles found</p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-surface border border-border rounded-xl p-6 hover:border-accent/40 transition-all duration-200"
              >
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <Badge variant={categoryVariant[item.category] || "gray"}>{item.category}</Badge>
                  <span className="flex items-center gap-1.5 text-muted text-xs">
                    <Calendar size={12} />
                    {item.date}
                  </span>
                  <span className="flex items-center gap-1.5 text-muted text-xs">
                    <User size={12} />
                    {item.author}
                  </span>
                </div>
                <Link to={`/news/${item.id}`}>
                  <h2 className="font-heading font-semibold text-light text-lg leading-snug hover:text-accent transition-colors mb-2">
                    {item.title}
                  </h2>
                </Link>
                <p className="text-muted text-sm leading-relaxed mb-4 line-clamp-2">{item.excerpt}</p>
                <Link
                  to={`/news/${item.id}`}
                  className="text-accent text-sm font-medium hover:underline"
                >
                  Read More →
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default RecentNews;
