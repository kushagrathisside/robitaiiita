// Academics page — program tabs with seat matrix and admission details.
import { useState } from "react";
import { FileText, ExternalLink, GraduationCap, Clock, Users } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Badge from "../../components/ui/Badge";
import { programs, academicCalendar } from "../../data/academics";

export function Academics() {
  const [activeTab, setActiveTab] = useState(programs[0].id);
  const active = programs.find((p) => p.id === activeTab);

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Academics"
        subtitle="Programs offered under the Center for Intelligent Robotics, IIIT Allahabad."
        crumbs={[{ label: "Academics" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-10 border-b border-border pb-4">
          {programs.map((p) => (
            <button
              key={p.id}
              onClick={() => setActiveTab(p.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all
                ${activeTab === p.id
                  ? "bg-accent/10 text-accent border border-accent/40"
                  : "text-muted hover:text-light border border-border hover:border-accent/30"
                }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {active && (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main info */}
            <div className="lg:col-span-2 space-y-6">
              <div>
                <h2 className="text-3xl font-heading font-bold text-light mb-2">{active.name}</h2>
                <div className="flex flex-wrap gap-3 mb-4">
                  <div className="flex items-center gap-1.5 text-muted text-sm">
                    <Clock size={14} className="text-accent" />
                    {active.duration}
                  </div>
                  <div className="flex items-center gap-1.5 text-muted text-sm">
                    <Users size={14} className="text-accent" />
                    Intake: {active.intake} seats
                  </div>
                  <div className="flex items-center gap-1.5 text-muted text-sm">
                    <GraduationCap size={14} className="text-accent" />
                    {active.admissionRoute}
                  </div>
                </div>
                <p className="text-muted leading-relaxed">{active.description}</p>
              </div>

              {/* Highlights */}
              <div className="bg-surface border border-border rounded-xl p-6">
                <h3 className="font-heading font-semibold text-light mb-4">Program Highlights</h3>
                <ul className="space-y-2.5">
                  {active.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-3 text-muted text-sm">
                      <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2 flex-shrink-0" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Seat matrix */}
            <div className="space-y-4">
              <div className="bg-surface border border-border rounded-xl p-5">
                <h3 className="font-heading font-semibold text-light mb-4">Seat Matrix</h3>
                <div className="space-y-3">
                  {active.seatMatrix.map((row) => (
                    <div key={row.category} className="flex items-center justify-between">
                      <span className="text-muted text-sm">{row.category}</span>
                      <span className="text-light font-semibold text-sm bg-accent/10 px-3 py-1 rounded-lg">
                        {row.seats}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-surface border border-border rounded-xl p-5">
                <h3 className="font-heading font-semibold text-light mb-3">Admission Route</h3>
                <Badge variant="teal">{active.admissionRoute}</Badge>
              </div>
            </div>
          </div>
        )}

        {/* Academic Calendar */}
        <div className="mt-16 bg-surface border border-border rounded-xl p-6">
          <h3 className="font-heading font-semibold text-light mb-4">Academic Documents</h3>
          <div className="flex flex-wrap gap-4">
            <a
              href={academicCalendar.pdfUrl}
              className="flex items-center gap-2 text-accent text-sm border border-accent/30 px-4 py-2.5 rounded-lg hover:bg-accent/10 transition-colors"
            >
              <FileText size={15} />
              Academic Calendar {academicCalendar.currentAcademicYear}
              <ExternalLink size={13} />
            </a>
            <a
              href={academicCalendar.holidayListUrl}
              className="flex items-center gap-2 text-accent text-sm border border-accent/30 px-4 py-2.5 rounded-lg hover:bg-accent/10 transition-colors"
            >
              <FileText size={15} />
              Holiday List
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Academics;
