// About Society page — mission, vision, governance structure, nature of Robita.
import { Bot, Users, BookOpen, Award, Cpu } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import SectionHeader from "../../components/ui/SectionHeader";
import { Link } from "react-router-dom";

export function AboutSociety() {
  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="About Robita"
        subtitle="The student robotics society of IIIT Allahabad, operating under the Center for Intelligent Robotics."
        crumbs={[{ label: "Robita", path: "/robita/activities" }, { label: "About" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-20">
        {/* Description */}
        <section className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <SectionHeader title="Who We Are" />
            <p className="text-muted leading-relaxed mb-4">
              Robita is the official student robotics society of Indian Institute of Information Technology,
              Allahabad, operating under the Center for Intelligent Robotics (CIR). Unlike conventional
              event-based college clubs, Robita is a research-centric institutional body — structured,
              autonomous, and academically accountable.
            </p>
            <p className="text-muted leading-relaxed">
              Robita provides the roof under which students can nurture their research projects, collaborate
              across disciplines, and grow into independent researchers. Every member belongs to a Research
              Group, contributes to ongoing projects, and is part of a larger mission to advance robotics
              and machine intelligence.
            </p>
          </div>
          <div className="bg-surface border border-border rounded-2xl aspect-video flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 bg-grid-pattern opacity-30" />
            <div className="flex flex-col items-center gap-3 z-10">
              <div className="w-16 h-16 bg-accent/10 border border-accent/30 rounded-full flex items-center justify-center">
                <Bot size={32} className="text-accent" />
              </div>
              <p className="text-muted text-sm">Robita — CIR, IIIT Allahabad</p>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="grid md:grid-cols-2 gap-6">
          <div className="bg-surface border border-border rounded-xl p-8">
            <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
              <Award size={22} className="text-accent" />
            </div>
            <h3 className="font-heading font-bold text-light text-xl mb-3">Mission</h3>
            <p className="text-muted leading-relaxed">
              To foster the research environment and motivate participation of IIIT Allahabad in the field
              of robotics, and to maintain healthy relations with robotics clubs of other colleges and
              institutions — contributing to a collaborative national robotics ecosystem.
            </p>
          </div>
          <div className="bg-surface border border-border rounded-xl p-8">
            <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
              <BookOpen size={22} className="text-accent" />
            </div>
            <h3 className="font-heading font-bold text-light text-xl mb-3">Vision</h3>
            <p className="text-muted leading-relaxed">
              To establish a sustainable, student-driven robotics research ecosystem that contributes to
              the advancement of robotics and machine intelligence, while nurturing the next generation
              of researchers and innovators at IIIT Allahabad.
            </p>
          </div>
        </section>

        {/* Nature of Robita */}
        <section>
          <SectionHeader title="The Nature of Robita" subtitle="What makes Robita different from a typical college club." />
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-surface border border-red-500/20 rounded-xl p-6">
              <div className="text-red-400 text-xs font-bold uppercase tracking-wider mb-3">NOT just</div>
              <h3 className="font-heading font-semibold text-light mb-2">An Event Club</h3>
              <p className="text-muted text-sm leading-relaxed">
                Robita does not exist primarily to organize events, hackathons, or competitions.
                These are ancillary activities — not the core purpose.
              </p>
            </div>
            <div className="bg-surface border border-red-500/20 rounded-xl p-6">
              <div className="text-red-400 text-xs font-bold uppercase tracking-wider mb-3">NOT just</div>
              <h3 className="font-heading font-semibold text-light mb-2">A Social Network</h3>
              <p className="text-muted text-sm leading-relaxed">
                Membership is not symbolic. Every Robita member is an active contributor with defined
                responsibilities within their Research Group.
              </p>
            </div>
            <div className="bg-surface border border-accent/30 rounded-xl p-6">
              <div className="text-accent text-xs font-bold uppercase tracking-wider mb-3">It IS</div>
              <h3 className="font-heading font-semibold text-light mb-2">A Research Institution</h3>
              <p className="text-muted text-sm leading-relaxed">
                Robita is a structured, constitutionally-governed research body. It maintains academic
                records, produces publications, and contributes meaningfully to CIR's research output.
              </p>
            </div>
          </div>
        </section>

        {/* Activities overview */}
        <section>
          <SectionHeader title="What We Do" />
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-surface border border-border rounded-xl p-6">
              <h3 className="font-heading font-semibold text-light mb-3">Internal Activities</h3>
              <ul className="space-y-2 text-muted text-sm">
                {["Monthly research group reviews", "Internal seminars and paper presentations", "Hands-on ROS, ML, and embedded systems workshops", "Annual Research Showcase", "Member onboarding sessions"].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-surface border border-border rounded-xl p-6">
              <h3 className="font-heading font-semibold text-light mb-3">External Activities</h3>
              <ul className="space-y-2 text-muted text-sm">
                {["Inter-IIT and national robotics competitions", "IEEE Robotics and Automation Society events", "Industry collaborations and research internships", "Smart India Hackathon participation", "Cross-institute robotics club collaborations"].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-4 text-center">
            <Link to="/robita/activities" className="text-accent text-sm font-medium hover:underline">
              View all activities →
            </Link>
          </div>
        </section>

        {/* Governance Structure */}
        <section>
          <SectionHeader
            title="Governance Structure"
            subtitle="A clear hierarchy that balances academic oversight with student autonomy."
          />
          <div className="flex flex-col items-center gap-0">
            {[
              { label: "Head CIR", sub: "Academic Director", color: "border-accent bg-accent/10 text-accent" },
              { label: "Moderator", sub: "Faculty/Senior Oversight", color: "border-purple-400/50 bg-purple-400/10 text-purple-300" },
              { label: "Research Group Leads + Management Committee", sub: "Student Leadership Layer", color: "border-blue-400/50 bg-blue-400/10 text-blue-300" },
              { label: "Student Members", sub: "All Robita Members", color: "border-border bg-surface text-muted" },
            ].map((tier, i) => (
              <div key={tier.label} className="flex flex-col items-center w-full max-w-lg">
                <div className={`w-full border-2 ${tier.color} rounded-xl px-6 py-4 text-center`}>
                  <p className="font-heading font-semibold text-sm">{tier.label}</p>
                  <p className="text-xs opacity-70 mt-0.5">{tier.sub}</p>
                </div>
                {i < 3 && (
                  <div className="w-0.5 h-6 bg-border" />
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default AboutSociety;
