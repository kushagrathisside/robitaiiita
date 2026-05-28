// Society Activities page — internal and external activity cards with tabs.
import { useState } from "react";
import {
  FileText, MonitorPlay, Microscope, Users, Award, Globe,
  BookOpen, Network, Cpu, Presentation, BarChart2
} from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import { internalActivities, externalActivities } from "../../data/societyActivities";

const iconMap = {
  FileText, MonitorPlay, Microscope, Users, Award, Globe,
  BookOpen, Network, Cpu, Presentation, BarChart2,
};

function ActivityCard({ activity }) {
  const Icon = iconMap[activity.iconName] || Award;
  return (
    <div className="bg-surface border border-border rounded-xl p-6 hover:border-accent/40 transition-all duration-200">
      <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
        <Icon size={22} className="text-accent" />
      </div>
      <h3 className="font-heading font-semibold text-light mb-2">{activity.title}</h3>
      <p className="text-muted text-sm leading-relaxed">{activity.description}</p>
    </div>
  );
}

export function SocietyActivities() {
  const [tab, setTab] = useState("internal");

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Society Activities"
        subtitle="What Robita does — internally and in the broader robotics ecosystem."
        crumbs={[{ label: "Robita", path: "/robita/about" }, { label: "Activities" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Tabs */}
        <div className="flex gap-2 mb-10">
          {["internal", "external"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-6 py-2.5 rounded-lg text-sm font-medium capitalize transition-all
                ${tab === t
                  ? "bg-accent/10 text-accent border border-accent/40"
                  : "text-muted border border-border hover:border-accent/30 hover:text-light"
                }`}
            >
              {t} Activities
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(tab === "internal" ? internalActivities : externalActivities).map((act) => (
            <ActivityCard key={act.id} activity={act} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default SocietyActivities;
