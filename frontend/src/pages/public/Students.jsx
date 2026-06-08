import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
import Avatar from "../../components/ui/Avatar";
import { membersApi, researchGroupsApi, avatarUrl } from "../../lib/api";
import { SkeletonCard } from "../../components/ui/Skeleton";

const roleBadgeVariant = {
  "Research Group Lead": "teal",
  "Management Committee": "blue",
  "CIR Head": "blue",
  Alumni: "gray",
  Faculty: "blue",
  Student: "gray",
};

export function Students() {
  const [members, setMembers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState("all");
  const [filterBatch, setFilterBatch] = useState("all");

  useEffect(() => {
    researchGroupsApi.list().then((r) => setGroups(r.data)).catch(() => {});
  }, []);

  const load = useCallback(() => { (async () => {
    setLoading(true);
    try {
      const params = { limit: 200 };
      if (filterGroup !== "all") params.research_group_id = filterGroup;
      if (filterBatch !== "all") params.batch = filterBatch;
      const res = await membersApi.list(params);
      setMembers(res.data);
    } catch {
      // show empty
    } finally {
      setLoading(false);
    }
  })(); }, [filterGroup, filterBatch]);

  useEffect(() => { load(); }, [load]);

  const filtered = members.filter((m) =>
    !search || m.name?.toLowerCase().includes(search.toLowerCase())
  );

  const batches = [...new Set(members.map((m) => m.batch).filter(Boolean))].sort((a, b) => b - a);
  const getGroup = (id) => groups.find((g) => g.id === id);

  return (
    <div>
      <PageHero title="Members" subtitle="Researchers, engineers, and students building the future of robotics at IIIT-Allahabad." />
      <div className="max-w-7xl mx-auto px-6 py-12 space-y-6">
        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search members..."
              className="w-full bg-surface border border-border rounded-lg pl-9 pr-4 py-2.5 text-sm text-light focus:outline-none focus:border-accent" />
          </div>
          <select value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)}
            className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent cursor-pointer">
            <option value="all">All Research Groups</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <select value={filterBatch} onChange={(e) => setFilterBatch(e.target.value)}
            className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent cursor-pointer">
            <option value="all">All Batches</option>
            {batches.map((b) => <option key={b} value={b}>Batch {b}</option>)}
          </select>
        </div>

        <p className="text-muted text-sm">{loading ? "Loading…" : `${filtered.length} member${filtered.length !== 1 ? "s" : ""}`}</p>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 bg-surface border border-border rounded-xl">
            <p className="text-muted">No members found.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((m) => {
              const group = getGroup(m.research_group_id);
              return (
                <Link key={m.id} to={`/members/students/${m.user_id}`}
                  className="bg-surface border border-border rounded-xl p-5 flex items-start gap-4 hover:border-accent/40 transition-colors">
                  <Avatar name={m.name} image={avatarUrl(m.avatar_path)} size="md" role={m.system_role} />
                  <div className="flex-1 min-w-0">
                    <p className="text-light font-semibold text-sm hover:text-accent transition-colors">{m.name}</p>
                    {m.batch && <p className="text-muted text-xs">Batch {m.batch}</p>}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {group && <Badge variant="teal">{group.short_name}</Badge>}
                      <Badge variant={roleBadgeVariant[m.system_role] || "gray"}>{m.system_role}</Badge>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Students;
