// Students page — filterable grid of student member cards.
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
import Avatar from "../../components/ui/Avatar";
import { members } from "../../data/members";
import { researchGroups } from "../../data/researchGroups";

const roleBadgeVariant = {
  "Research Group Lead": "teal",
  "Management Committee": "blue",
  Student: "gray",
};

const batches = [...new Set(members.map((m) => m.batch))].sort((a, b) => b - a);

export function Students() {
  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState("all");
  const [filterBatch, setFilterBatch] = useState("all");

  const filtered = useMemo(() => {
    return members.filter((m) => {
      const matchSearch = m.name.toLowerCase().includes(search.toLowerCase());
      const matchGroup = filterGroup === "all" || m.researchGroupId === filterGroup;
      const matchBatch = filterBatch === "all" || m.batch === filterBatch;
      return matchSearch && matchGroup && matchBatch;
    });
  }, [search, filterGroup, filterBatch]);

  const getGroup = (id) => researchGroups.find((g) => g.id === id);

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Student Members"
        subtitle="Researchers and students across Robita's six research groups."
        crumbs={[{ label: "Members", path: "/members/mentors" }, { label: "Students" }]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-8">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name..."
              className="w-full bg-surface border border-border rounded-lg pl-9 pr-4 py-2.5 text-sm text-light focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <select
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
            className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent transition-colors cursor-pointer"
          >
            <option value="all">All Research Groups</option>
            {researchGroups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
          <select
            value={filterBatch}
            onChange={(e) => setFilterBatch(e.target.value)}
            className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent transition-colors cursor-pointer"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b} value={b}>Batch {b}</option>
            ))}
          </select>
        </div>

        <p className="text-muted text-sm mb-6">{filtered.length} member{filtered.length !== 1 ? "s" : ""} found</p>

        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <Search size={40} className="text-muted mx-auto mb-4" />
            <p className="text-light font-semibold mb-2">No members found</p>
            <p className="text-muted text-sm">Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((member) => {
              const group = getGroup(member.researchGroupId);
              return (
                <Link
                  key={member.id}
                  to={`/members/students/${member.id}`}
                  className="bg-surface border border-border rounded-xl p-5 hover:border-accent/40 hover:shadow-teal-glow/20 transition-all duration-200 flex flex-col items-center text-center gap-3 cursor-pointer"
                >
                  <Avatar name={member.name} size="lg" role={member.role} />
                  <div>
                    <p className="text-light font-semibold text-sm">{member.name}</p>
                    <p className="text-muted text-xs mt-0.5">{member.program.replace("M.Tech ", "")}</p>
                    <p className="text-muted text-xs">Batch {member.batch}</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {group && <Badge variant="teal">{group.shortName}</Badge>}
                    {member.role !== "Student" && (
                      <Badge variant={roleBadgeVariant[member.role] || "gray"}>{member.role}</Badge>
                    )}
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
