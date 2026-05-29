import { useState, useEffect } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { ArrowLeft, Calendar, User } from "lucide-react";
import Badge from "../../components/ui/Badge";
import { newsApi } from "../../lib/api";

const categoryVariant = {
  "Guest Lecture": "blue", Workshop: "teal", Competition: "amber",
  Achievement: "teal", Event: "blue", Announcement: "blue", Other: "gray",
};

export function NewsDetail() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    newsApi.get(id)
      .then((r) => setArticle(r.data))
      .catch((e) => { if (e.response?.status === 404) setNotFound(true); })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="h-8 bg-surface rounded-lg w-3/4 mb-4 animate-pulse" />
        <div className="h-4 bg-surface rounded-lg w-1/2 mb-8 animate-pulse" />
        <div className="space-y-3">
          {Array(5).fill(0).map((_, i) => <div key={i} className="h-4 bg-surface rounded-lg animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (notFound || !article) return <Navigate to="/news" replace />;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <Link to="/news" className="flex items-center gap-2 text-muted hover:text-accent text-sm transition-colors mb-8">
        <ArrowLeft size={14} /> Back to News
      </Link>

      <div className="h-56 bg-gradient-to-br from-accent/10 to-blue-500/10 rounded-2xl flex items-center justify-center mb-8">
        <Badge variant={categoryVariant[article.category] || "gray"}>{article.category}</Badge>
      </div>

      <div className="flex items-center gap-4 text-muted text-sm mb-4">
        <div className="flex items-center gap-1.5">
          <Calendar size={13} />
          {article.published_date ? new Date(article.published_date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—"}
        </div>
        <div className="flex items-center gap-1.5">
          <User size={13} /> {article.author}
        </div>
      </div>

      <h1 className="text-3xl font-heading font-bold text-light mb-8 leading-tight">{article.title}</h1>

      <div className="prose prose-invert max-w-none">
        {article.body?.split("\n").map((para, i) =>
          para.trim() ? <p key={i} className="text-muted leading-relaxed mb-4">{para}</p> : <br key={i} />
        )}
      </div>
    </div>
  );
}

export default NewsDetail;
