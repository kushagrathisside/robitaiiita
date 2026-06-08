import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Search, Mail, ExternalLink } from "lucide-react";
import { membersApi, researchGroupsApi, avatarUrl } from "../../lib/api";
import Badge from "../../components/ui/Badge";
import Avatar from "../../components/ui/Avatar";
import { SkeletonCard } from "../../components/ui/Skeleton";

const roleBadge = {
  "Research Group Lead": "teal",
  "Management Committee": "blue",
  "CIR Head": "blue",
  Moderator: "amber",
  Admin: "red",
  Faculty: "blue",
  Alumni: "gray",
  Student: "gray",
};

export function PeopleDirectory() {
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
      // show empty state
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
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name..."
            className="w-full bg-surface border border-border rounded-lg pl-9 pr-4 py-2.5 text-sm text-light focus:outline-none focus:border-accent transition-colors"
          />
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
        <div className="grid sm:grid-cols-2 gap-4">
          {Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-surface border border-border rounded-xl">
          <Search size={36} className="text-muted mx-auto mb-3" />
          <p className="text-light font-semibold">No members found</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((member) => {
            const group = getGroup(member.research_group_id);
            return (
              <div key={member.id} className="bg-surface border border-border rounded-xl p-5 flex items-start gap-4 hover:border-accent/30 transition-colors">
                <Link to={`/members/students/${member.user_id}`} className="flex-shrink-0">
                  <Avatar name={member.name} image={avatarUrl(member.avatar_path)} size="md" role={member.system_role} />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Link to={`/members/students/${member.user_id}`}
                      className="text-light font-semibold text-sm hover:text-accent transition-colors">
                      {member.name}
                    </Link>
                    <Link to={`/members/students/${member.user_id}`}
                      className="text-muted hover:text-accent transition-colors flex-shrink-0">
                      <ExternalLink size={11} />
                    </Link>
                  </div>
                  {member.program && <p className="text-muted text-xs mt-0.5 truncate">{member.program}</p>}
                  {member.batch && <p className="text-muted text-xs">Batch {member.batch}</p>}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {group && <Badge variant="teal">{group.short_name}</Badge>}
                    <Badge variant={roleBadge[member.system_role] || "gray"}>{member.system_role}</Badge>
                    {member.role_in_group === "lead" && <Badge variant="teal">Lead</Badge>}
                  </div>
                  <div className="flex items-center gap-1.5 mt-2">
                    <Mail size={12} className="text-muted" />
                    <a href={`mailto:${member.email}`} className="text-muted text-xs hover:text-accent transition-colors truncate">
                      {member.email}
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PeopleDirectory;
