import { useState, useEffect } from "react";
import PageHero from "../../components/ui/PageHero";
import Avatar from "../../components/ui/Avatar";
import Badge from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";
import { publicApi, avatarUrl } from "../../lib/api";

function PresidentCard({ member }) {
  return (
    <div className="flex justify-center mb-14">
      <div className="bg-surface border-2 border-accent/40 rounded-2xl p-8 max-w-sm w-full text-center shadow-teal-glow">
        <Avatar
          name={member.name}
          image={avatarUrl(member.avatar_path)}
          size="xl"
          role="President"
          className="mx-auto mb-4"
        />
        <Badge variant="amber" className="mb-2">President</Badge>
        <h2 className="font-heading font-bold text-light text-2xl mb-1">{member.name}</h2>
        {member.batch && <p className="text-muted text-sm mb-1">Batch {member.batch}</p>}
        {member.program && <p className="text-muted text-xs mb-4">{member.program}</p>}
        {member.bio && <p className="text-muted text-sm leading-relaxed">{member.bio}</p>}
      </div>
    </div>
  );
}

function PortfolioCard({ member }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-5 hover:border-accent/40 transition-all duration-200">
      <div className="flex items-start gap-4 mb-3">
        <Avatar name={member.name} image={avatarUrl(member.avatar_path)} size="md" />
        <div className="min-w-0">
          <p className="text-light font-semibold text-sm leading-tight">{member.name}</p>
          {member.batch && <p className="text-muted text-xs mt-0.5">Batch {member.batch}</p>}
        </div>
      </div>
      {member.position_title && (
        <Badge variant="blue" className="mb-3">{member.position_title}</Badge>
      )}
      {member.bio && <p className="text-muted text-sm leading-relaxed">{member.bio}</p>}
    </div>
  );
}

export function ManagementCommittee() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi.committee()
      .then((r) => setMembers(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const president = members.find((m) => m.position_title === "President");
  const leads = members.filter((m) => m.position_title !== "President");

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Management Committee"
        subtitle="The operational and administrative body of Robita, responsible for logistics, events, documentation, communications, and institutional coordination."
        crumbs={[{ label: "Robita", path: "/robita/about" }, { label: "Management Committee" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {loading ? (
          <div className="space-y-8">
            <div className="flex justify-center">
              <div className="bg-surface border border-border rounded-2xl p-8 max-w-sm w-full">
                <div className="flex flex-col items-center gap-3">
                  <Skeleton className="w-20 h-20 rounded-full" />
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-surface border border-border rounded-xl p-5 space-y-3">
                  <div className="flex gap-3">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div className="space-y-1 flex-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                  <Skeleton className="h-5 w-40 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {president && <PresidentCard member={president} />}

            {leads.length > 0 && (
              <>
                <h2 className="font-heading font-semibold text-light text-lg mb-6">Portfolio Leads</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {leads.map((m) => <PortfolioCard key={m.id} member={m} />)}
                </div>
              </>
            )}

            {members.length === 0 && (
              <div className="text-center py-16 bg-surface border border-border rounded-xl">
                <p className="text-muted">Management committee not yet configured.</p>
              </div>
            )}
          </>
        )}

        {/* Constitutional note */}
        <div className="mt-14 bg-surface border border-border rounded-xl p-6">
          <p className="text-muted text-sm leading-relaxed">
            <span className="text-light font-medium">Separation of powers: </span>
            The Management Committee holds operational authority over logistics, events, documentation,
            and communications. It cannot interfere in the technical decisions, project assignments,
            or scientific methodologies of the Research Groups, which operate with full internal autonomy.
            All MC members serve a non-repeatable one-year tenure.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ManagementCommittee;
