// People Directory — searchable directory of all Robita members (portal only).
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search, Mail, ExternalLink } from "lucide-react";
import { members } from "../../data/members";
import { researchGroups } from "../../data/researchGroups";
import Badge from "../../components/ui/Badge";
import Avatar from "../../components/ui/Avatar";

const roleBadge = {
  "Research Group Lead": "teal",
  "Management Committee": "blue",
  Student: "gray",
};

const batches = [...new Set(members.map((m) => m.batch))].sort((a, b) => b - a);

export function PeopleDirectory() {
  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState("all");
  const [filterRole, setFilterRole] = useState("all");
  const [filterBatch, setFilterBatch] = useState("all");

  const filtered = useMemo(() => {
    return members.filter((m) => {
      const matchSearch = m.name.toLowerCase().includes(search.toLowerCase());
      const matchGroup = filterGroup === "all" || m.researchGroupId === filterGroup;
      const matchRole = filterRole === "all" || m.role === filterRole;
      const matchBatch = filterBatch === "all" || m.batch === filterBatch;
      return matchSearch && matchGroup && matchRole && matchBatch;
    });
  }, [search, filterGroup, filterRole, filterBatch]);

  const getGroup = (id) => researchGroups.find((g) => g.id === id);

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
        <select value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)} className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent cursor-pointer">
          <option value="all">All Research Groups</option>
          {researchGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent cursor-pointer">
          <option value="all">All Roles</option>
          <option value="Research Group Lead">Research Group Lead</option>
          <option value="Management Committee">Management Committee</option>
          <option value="Student">Student</option>
        </select>
        <select value={filterBatch} onChange={(e) => setFilterBatch(e.target.value)} className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent cursor-pointer">
          <option value="all">All Batches</option>
          {batches.map((b) => <option key={b} value={b}>Batch {b}</option>)}
        </select>
      </div>

      <p className="text-muted text-sm">{filtered.length} member{filtered.length !== 1 ? "s" : ""}</p>

      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-surface border border-border rounded-xl">
          <Search size={36} className="text-muted mx-auto mb-3" />
          <p className="text-light font-semibold">No members found</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((member) => {
            const group = getGroup(member.researchGroupId);
            const profileId = member.user_id || member.id;
            return (
              <div
                key={member.id}
                className="bg-surface border border-border rounded-xl p-5 flex items-start gap-4 hover:border-accent/30 transition-colors"
              >
                <Link to={`/members/students/${profileId}`} className="flex-shrink-0">
                  <Avatar name={member.name} size="md" role={member.role} />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Link to={`/members/students/${profileId}`}
                      className="text-light font-semibold text-sm hover:text-accent transition-colors">
                      {member.name}
                    </Link>
                    <Link to={`/members/students/${profileId}`}
                      className="text-muted hover:text-accent transition-colors flex-shrink-0">
                      <ExternalLink size={11} />
                    </Link>
                  </div>
                  <p className="text-muted text-xs mt-0.5">{member.program.replace("M.Tech ", "M.Tech ")}</p>
                  <p className="text-muted text-xs">Batch {member.batch}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {group && <Badge variant="teal">{group.shortName}</Badge>}
                    <Badge variant={roleBadge[member.role] || "gray"}>{member.role}</Badge>
                  </div>
                  <div className="flex items-center gap-1.5 mt-2">
                    <Mail size={12} className="text-muted" />
                    <a href={`mailto:${member.email}`} className="text-muted text-xs hover:text-accent transition-colors">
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
