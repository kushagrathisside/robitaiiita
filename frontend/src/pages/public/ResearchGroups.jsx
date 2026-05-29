import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Users, BookOpen, ArrowRight } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
import { researchGroupsApi } from "../../lib/api";
import { SkeletonCard } from "../../components/ui/Skeleton";

function GroupCard({ group }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-6 hover:border-accent/50 transition-all duration-200 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Badge variant="teal" className="mb-2">{group.short_name}</Badge>
          <h3 className="text-light font-heading font-bold text-xl leading-tight">{group.name}</h3>
        </div>
        <Badge variant="green">{group.status === "active" ? "Active" : group.status}</Badge>
      </div>

      <p className="text-muted text-sm leading-relaxed flex-1">{group.description}</p>

      <div className="flex flex-wrap gap-1.5">
        {(group.tags || []).slice(0, 3).map((tag) => (
          <span key={tag} className="bg-white/5 text-muted text-xs px-2.5 py-1 rounded-full border border-border">
            {tag}
          </span>
        ))}
      </div>

      <div className="border-t border-border pt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-muted text-xs mb-1">Supervisor</p>
          <p className="text-light text-sm font-medium">{group.supervisor}</p>
        </div>
        <div>
          <p className="text-muted text-xs mb-1">Group Lead</p>
          <p className="text-light text-sm font-medium">{group.lead_name || "—"}</p>
          {group.lead_batch && <p className="text-muted text-xs">Batch {group.lead_batch}</p>}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted border-t border-border pt-4">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1"><Users size={12} /> {group.member_count} members</span>
          <span className="flex items-center gap-1"><BookOpen size={12} /> Formed {group.formed}</span>
        </div>
        <Link to={`/research-groups/${group.id}/publications`}
          className="flex items-center gap-1 text-accent hover:underline">
          Publications <ArrowRight size={11} />
        </Link>
      </div>
    </div>
  );
}

export function ResearchGroups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    researchGroupsApi.list()
      .then((r) => setGroups(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHero
        title="Research Groups"
        subtitle="Explore the six research groups at the Centre for Intelligent Robotics, each pushing the boundaries of a different robotics domain."
      />
      <div className="max-w-7xl mx-auto px-6 py-12">
        {loading ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {groups.map((g) => <GroupCard key={g.id} group={g} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export default ResearchGroups;
