// Management Committee page — president featured, then portfolio leads grid.
import PageHero from "../../components/ui/PageHero";
import Avatar from "../../components/ui/Avatar";
import Badge from "../../components/ui/Badge";
import { managementCommittee } from "../../data/managementCommittee";

export function ManagementCommittee() {
  const president = managementCommittee.find((m) => m.role === "President");
  const leads = managementCommittee.filter((m) => m.role !== "President");

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Management Committee"
        subtitle="The operational and administrative body of Robita, responsible for logistics, events, documentation, communications, and institutional coordination."
        crumbs={[{ label: "Robita", path: "/robita/about" }, { label: "Management Committee" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* President */}
        {president && (
          <div className="flex justify-center mb-14">
            <div className="bg-surface border-2 border-accent/40 rounded-2xl p-8 max-w-sm w-full text-center shadow-teal-glow">
              <Avatar name={president.name} size="xl" role="President" className="mx-auto mb-4" />
              <Badge variant="amber" className="mb-2">President</Badge>
              <h2 className="font-heading font-bold text-light text-2xl mb-1">{president.name}</h2>
              <p className="text-muted text-sm mb-1">Batch {president.batch}</p>
              <p className="text-muted text-xs mb-4">{president.program}</p>
              <p className="text-muted text-sm leading-relaxed">{president.bio}</p>
            </div>
          </div>
        )}

        {/* Leads */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {leads.map((member) => (
            <div
              key={member.id}
              className="bg-surface border border-border rounded-xl p-5 hover:border-accent/40 transition-all duration-200"
            >
              <div className="flex items-start gap-4 mb-3">
                <Avatar name={member.name} size="md" />
                <div className="min-w-0">
                  <p className="text-light font-semibold text-sm leading-tight">{member.name}</p>
                  <p className="text-muted text-xs mt-0.5">Batch {member.batch}</p>
                </div>
              </div>
              <Badge variant="blue" className="mb-3">{member.portfolio}</Badge>
              <p className="text-muted text-sm leading-relaxed">{member.bio}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ManagementCommittee;
