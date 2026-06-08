import PageHero from "../../components/ui/PageHero";
import { Calendar, Vote, Users, Clock, Info } from "lucide-react";

const timeline = [
  { phase: "Nomination Period", description: "Eligible members submit nominations for President and portfolio leads.", status: "TBD" },
  { phase: "Voting Period", description: "All active Student Members cast votes through the official Election Committee process.", status: "TBD" },
  { phase: "Results Declaration", description: "Results announced by the Election Committee under the authority of the Head, CIR.", status: "TBD" },
  { phase: "Constitution of Committee", description: "New Management Committee formally constituted; handover completed.", status: "TBD" },
];

const eligibility = [
  { role: "President", criteria: "Active M.Tech / PhD student of IIIT Allahabad with at least one semester of membership in Robita." },
  { role: "Portfolio Leads", criteria: "Active enrolled students of IIIT Allahabad who are registered members of Robita." },
];

export function Elections() {
  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Elections"
        subtitle="Governance elections for the Management Committee of Robita — Robotics Club, IIIT Allahabad."
        crumbs={[{ label: "Robita", path: "/robita/about" }, { label: "Elections" }]}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">

        {/* Status banner */}
        <div className="bg-surface border border-accent/30 rounded-2xl p-7 flex items-start gap-5">
          <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
            <Vote size={22} className="text-accent" />
          </div>
          <div>
            <p className="text-muted text-xs font-semibold uppercase tracking-widest mb-1">Current Status</p>
            <h2 className="font-heading font-bold text-light text-2xl">Elections — To Be Declared</h2>
            <p className="text-muted text-sm mt-2 leading-relaxed">
              The next election cycle has not yet been announced. The Head, CIR will constitute an
              Election Committee when the process is initiated. All dates listed below will be updated
              once officially notified.
            </p>
          </div>
        </div>

        {/* Election timeline */}
        <div className="bg-surface border border-border rounded-2xl p-7">
          <h3 className="font-heading font-bold text-light text-lg mb-6 flex items-center gap-2">
            <Calendar size={17} className="text-accent" /> Election Timeline
          </h3>
          <div className="space-y-4">
            {timeline.map((item, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="flex flex-col items-center mt-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-border border-2 border-muted flex-shrink-0" />
                  {i < timeline.length - 1 && <div className="w-px h-8 bg-border mt-1" />}
                </div>
                <div className="flex-1 pb-2">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <p className="text-light text-sm font-semibold">{item.phase}</p>
                    <span className="text-xs text-muted border border-border rounded-full px-2.5 py-0.5 flex items-center gap-1.5">
                      <Clock size={10} /> {item.status}
                    </span>
                  </div>
                  <p className="text-muted text-xs mt-1 leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Eligible positions */}
        <div className="bg-surface border border-border rounded-2xl p-7">
          <h3 className="font-heading font-bold text-light text-lg mb-6 flex items-center gap-2">
            <Users size={17} className="text-accent" /> Elected Positions
          </h3>
          <div className="space-y-4">
            {eligibility.map((item, i) => (
              <div key={i} className="bg-primary border border-border rounded-xl p-4">
                <p className="text-light text-sm font-semibold mb-1">{item.role}</p>
                <p className="text-muted text-xs leading-relaxed">{item.criteria}</p>
              </div>
            ))}
          </div>
          <p className="text-muted text-xs mt-4 leading-relaxed">
            Portfolio Lead positions include: Logistics, Events, Documentation, Social Media & Communications,
            Corporate Relations & Opportunities, Open Source & Technical Infrastructure, Publications, and Treasurer.
          </p>
        </div>

        {/* Constitutional authority */}
        <div className="flex items-start gap-3 bg-surface border border-border rounded-2xl p-6">
          <Info size={16} className="text-accent flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-light text-sm font-semibold mb-1">Constitutional Authority — Chapter 10</p>
            <p className="text-muted text-xs leading-relaxed">
              All elections are conducted under Chapter 10 of the Provisional Constitution of Robita.
              The Head, CIR constitutes the Election Committee and has final authority over the election
              process. The President and Management Committee serve a tenure of one (1) year from the
              date of formal constitution. Positions not filled through election may be filled through
              nomination by the Head, CIR.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}

export default Elections;
