import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Calendar, ArrowRight } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
import { newsApi } from "../../lib/api";
import { SkeletonCard } from "../../components/ui/Skeleton";

const categoryVariant = {
  Achievement: "teal", Event: "blue", Workshop: "amber",
  Publication: "teal", Announcement: "blue", "Guest Lecture": "gray",
  Competition: "amber", Other: "gray",
};

const CATEGORIES = ["All", "Achievement", "Event", "Workshop", "Publication", "Announcement", "Competition", "Other"];

export function RecentNews() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    newsApi.list({ limit: 50 })
      .then((r) => setArticles(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === "All" ? articles : articles.filter((a) => a.category === filter);

  return (
    <div>
      <PageHero title="News & Announcements" subtitle="Latest updates from the Centre for Intelligent Robotics." />
      <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setFilter(c)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-all
                ${filter === c ? "bg-accent/10 border-accent/40 text-accent" : "border-border text-muted hover:text-light"}`}>
              {c}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(3).fill(0).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 bg-surface border border-border rounded-xl">
            <p className="text-muted">No articles in this category.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((a) => (
              <div key={a.id} className="bg-surface border border-border rounded-xl overflow-hidden hover:border-accent/40 transition-colors flex flex-col">
                <div className="h-36 bg-gradient-to-br from-accent/10 to-blue-500/10 flex items-center justify-center">
                  <Badge variant={categoryVariant[a.category] || "gray"}>{a.category}</Badge>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="text-light font-semibold text-sm leading-snug line-clamp-2 flex-1">{a.title}</h3>
                  <p className="text-muted text-xs mt-2 line-clamp-2 leading-relaxed">{a.excerpt}</p>
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-1.5 text-muted text-xs">
                      <Calendar size={11} />
                      {a.published_date ? new Date(a.published_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                    </div>
                    <Link to={`/news/${a.id}`} className="flex items-center gap-1 text-accent text-xs hover:underline">
                      Read more <ArrowRight size={11} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default RecentNews;
