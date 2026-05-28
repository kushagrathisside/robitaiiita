// News detail page — full article view with related news.
import { Link, useParams, Navigate } from "react-router-dom";
import { ArrowLeft, Calendar, User } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
import { news } from "../../data/news";

const categoryVariant = {
  "Guest Lecture": "blue",
  Workshop: "teal",
  Competition: "amber",
  Announcement: "gray",
};

export function NewsDetail() {
  const { id } = useParams();
  const article = news.find((n) => n.id === id);

  if (!article) return <Navigate to="/news" replace />;

  const related = news.filter((n) => n.id !== id).slice(0, 2);

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title={article.title}
        crumbs={[{ label: "Recent News", path: "/news" }, { label: article.category }]}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link
          to="/news"
          className="inline-flex items-center gap-2 text-muted text-sm hover:text-accent transition-colors mb-8"
        >
          <ArrowLeft size={15} />
          Back to News
        </Link>

        <article className="bg-surface border border-border rounded-2xl p-8 mb-12">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <Badge variant={categoryVariant[article.category] || "gray"}>{article.category}</Badge>
            <span className="flex items-center gap-1.5 text-muted text-sm">
              <Calendar size={13} />
              {article.date}
            </span>
            <span className="flex items-center gap-1.5 text-muted text-sm">
              <User size={13} />
              {article.author}
            </span>
          </div>

          <div className="prose prose-invert max-w-none">
            {article.body.split("\n\n").map((para, i) => (
              <p key={i} className="text-muted leading-relaxed mb-4 text-base">
                {para}
              </p>
            ))}
          </div>
        </article>

        {/* Related */}
        {related.length > 0 && (
          <div>
            <h3 className="font-heading font-bold text-light text-xl mb-5">Related Articles</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/news/${item.id}`}
                  className="bg-surface border border-border rounded-xl p-5 hover:border-accent/40 transition-all duration-200 block"
                >
                  <Badge variant={categoryVariant[item.category] || "gray"} className="mb-2">{item.category}</Badge>
                  <h4 className="font-heading font-semibold text-light text-sm leading-snug mb-2 line-clamp-2">
                    {item.title}
                  </h4>
                  <p className="text-muted text-xs">{item.date}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default NewsDetail;
