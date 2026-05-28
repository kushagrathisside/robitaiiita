// Mentors page — faculty mentor cards with bio and links.
import { ExternalLink, Mail, Quote } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Avatar from "../../components/ui/Avatar";
import { mentors } from "../../data/mentors";

export function Mentors() {
  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Mentors"
        subtitle="Faculty mentors and academic supervisors of the Center for Intelligent Robotics."
        crumbs={[{ label: "Members", path: "/members/students" }, { label: "Mentors" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Quote */}
        <div className="text-center mb-14">
          <Quote size={48} className="text-accent/30 mx-auto mb-4" />
          <blockquote className="text-2xl md:text-3xl font-heading font-medium text-light italic max-w-3xl mx-auto leading-relaxed">
            "A mediocre teacher tells. A good teacher explains. A superior teacher demonstrates.
            A great teacher inspires."
          </blockquote>
          <cite className="text-muted text-sm mt-4 block not-italic">— William Arthur Ward</cite>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {mentors.map((mentor) => (
            <div
              key={mentor.id}
              className="bg-surface border border-border rounded-xl p-6 hover:border-accent/40 transition-all duration-200 flex gap-5"
            >
              <Avatar name={mentor.name} size="lg" className="flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <h3 className="font-heading font-bold text-light text-lg leading-tight">{mentor.name}</h3>
                <p className="text-accent text-sm font-medium mt-0.5">{mentor.designation}</p>
                <p className="text-muted text-xs mt-0.5 mb-3">{mentor.department}</p>

                <p className="text-muted text-xs mb-2 font-medium">Specialization</p>
                <p className="text-light text-sm mb-4">{mentor.specialization}</p>

                <p className="text-muted text-sm leading-relaxed mb-4 line-clamp-3">{mentor.bio}</p>

                <div className="flex items-center gap-4">
                  {mentor.email && (
                    <a
                      href={`mailto:${mentor.email}`}
                      className="flex items-center gap-1.5 text-muted text-xs hover:text-accent transition-colors"
                    >
                      <Mail size={13} />
                      {mentor.email}
                    </a>
                  )}
                  {mentor.profileUrl && mentor.profileUrl !== "#" && (
                    <a
                      href={mentor.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-muted text-xs hover:text-accent transition-colors"
                    >
                      <ExternalLink size={13} />
                      Profile
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Mentors;
