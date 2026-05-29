import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { BookOpen, ArrowLeft, ExternalLink } from "lucide-react";
import { researchGroupsApi, publicationsApi, membersApi } from "../../lib/api";
import { SkeletonCard } from "../../components/ui/Skeleton";
import PageHero from "../../components/ui/PageHero";

export function GroupPublications() {
  const { groupId } = useParams();
  const [group, setGroup] = useState(null);
  const [pubs, setPubs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId) return;
    (async () => {
      try {
        const [grpRes, membersRes] = await Promise.all([
          researchGroupsApi.get(groupId),
          membersApi.list({ research_group_id: groupId, limit: 100 }),
        ]);
        setGroup(grpRes.data);

        // Fetch publications for each member in parallel
        const memberPubs = await Promise.all(
          membersRes.data.map((m) =>
            m.user_id
              ? publicationsApi.list(m.user_id).then((r) =>
                  r.data.map((p) => ({ ...p, author_name: m.name }))
                ).catch(() => [])
              : []
          )
        );
        const all = memberPubs.flat();
        // Sort by year descending, then title
        all.sort((a, b) => (b.year || 0) - (a.year || 0) || a.title.localeCompare(b.title));
        setPubs(all);
      } catch {
        // show empty state
      } finally {
        setLoading(false);
      }
    })();
  }, [groupId]);

  // Group by year
  const byYear = pubs.reduce((acc, p) => {
    const y = p.year || "Unknown";
    if (!acc[y]) acc[y] = [];
    acc[y].push(p);
    return acc;
  }, {});
  const years = Object.keys(byYear).sort((a, b) => b - a);

  return (
    <div>
      <PageHero
        title={group ? `${group.name} — Publications` : "Publications"}
        subtitle={group?.description}
      />
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-8">
        <Link to="/research-groups" className="flex items-center gap-2 text-muted hover:text-accent text-sm transition-colors">
          <ArrowLeft size={14} /> Back to Research Groups
        </Link>

        {loading ? (
          <div className="space-y-4">{Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : pubs.length === 0 ? (
          <div className="text-center py-16 bg-surface border border-border rounded-xl">
            <BookOpen size={36} className="text-muted mx-auto mb-3" />
            <p className="text-light font-semibold">No publications yet</p>
            <p className="text-muted text-sm mt-1">Members can add publications from their profile page.</p>
          </div>
        ) : (
          <>
            <p className="text-muted text-sm">{pubs.length} publication{pubs.length !== 1 ? "s" : ""} from {group?.member_count || "—"} members</p>
            {years.map((year) => (
              <div key={year}>
                <h3 className="text-accent font-heading font-semibold text-lg mb-4 border-b border-border pb-2">
                  {year}
                </h3>
                <div className="space-y-4">
                  {byYear[year].map((pub) => (
                    <div key={pub.id} className="bg-surface border border-border rounded-xl p-5">
                      <p className="text-light font-semibold text-sm leading-snug">{pub.title}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted mt-2">
                        {pub.authors && <span>{pub.authors}</span>}
                        {pub.venue && <><span>·</span><span className="italic">{pub.venue}</span></>}
                        <span>· Added by {pub.author_name}</span>
                      </div>
                      {pub.url && (
                        <a href={pub.url} target="_blank" rel="noreferrer"
                          className="flex items-center gap-1 text-accent text-xs mt-2 hover:underline w-fit">
                          <ExternalLink size={11} /> View paper
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

export default GroupPublications;
