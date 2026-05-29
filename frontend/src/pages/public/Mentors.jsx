import { useState, useEffect } from "react";
import { ExternalLink, Mail, Building2, FlaskConical, Quote } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import Avatar from "../../components/ui/Avatar";
import Badge from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";
import { publicApi, avatarUrl } from "../../lib/api";

function MentorCard({ mentor, featured }) {
  return (
    <div className={`bg-surface border rounded-xl p-6 hover:border-accent/40 transition-all duration-200 flex gap-5
      ${featured ? "border-accent/30 shadow-teal-glow col-span-full" : "border-border"}`}>
      <Avatar name={mentor.name} image={avatarUrl(mentor.avatar_path)} size={featured ? "xl" : "lg"} className="flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-start gap-2 mb-1">
          <h3 className={`font-heading font-bold text-light leading-tight ${featured ? "text-xl" : "text-lg"}`}>
            {mentor.name}
          </h3>
          {mentor.role === "CIR Head" && <Badge variant="amber">Head of CIR</Badge>}
        </div>

        {(mentor.designation || mentor.position_title) && (
          <p className="text-accent text-sm font-medium mt-0.5">
            {mentor.designation || mentor.position_title}
          </p>
        )}
        {mentor.department && (
          <div className="flex items-center gap-1.5 text-muted text-xs mt-0.5 mb-3">
            <Building2 size={11} />
            {mentor.department}
          </div>
        )}

        {mentor.research_interests && (
          <div className="mb-3">
            <p className="text-muted text-xs font-medium mb-1 flex items-center gap-1">
              <FlaskConical size={11} /> Research Interests
            </p>
            <p className="text-light text-sm leading-relaxed">{mentor.research_interests}</p>
          </div>
        )}

        {mentor.bio && (
          <p className="text-muted text-sm leading-relaxed mb-3 line-clamp-3">{mentor.bio}</p>
        )}

        <div className="flex items-center gap-4 flex-wrap">
          {mentor.office && (
            <span className="text-muted text-xs">{mentor.office}</span>
          )}
          {mentor.joining_year && (
            <span className="text-muted text-xs">Joined {mentor.joining_year}</span>
          )}
          {mentor.linkedin_url && (
            <a href={mentor.linkedin_url} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 text-muted text-xs hover:text-accent transition-colors">
              <ExternalLink size={13} /> Profile
            </a>
          )}
          {mentor.portfolio_url && (
            <a href={mentor.portfolio_url} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 text-muted text-xs hover:text-accent transition-colors">
              <ExternalLink size={13} /> Website
            </a>
          )}
          {mentor.github_url && (
            <a href={mentor.github_url} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 text-muted text-xs hover:text-accent transition-colors">
              <ExternalLink size={13} /> GitHub
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function Mentors() {
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi.mentors()
      .then((r) => setMentors(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cirHead = mentors.find((m) => m.role === "CIR Head");
  const faculty = mentors.filter((m) => m.role !== "CIR Head");

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Mentors"
        subtitle="Faculty mentors and academic supervisors of the Centre for Intelligent Robotics."
        crumbs={[{ label: "Members", path: "/members/students" }, { label: "Mentors" }]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-14">
          <Quote size={48} className="text-accent/30 mx-auto mb-4" />
          <blockquote className="text-2xl md:text-3xl font-heading font-medium text-light italic max-w-3xl mx-auto leading-relaxed">
            "A mediocre teacher tells. A good teacher explains. A superior teacher demonstrates.
            A great teacher inspires."
          </blockquote>
          <cite className="text-muted text-sm mt-4 block not-italic">— William Arthur Ward</cite>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-surface border border-border rounded-xl p-6 flex gap-5">
                <Skeleton className="w-16 h-16 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : mentors.length === 0 ? (
          <div className="text-center py-16 bg-surface border border-border rounded-xl">
            <p className="text-muted">No mentors found.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {cirHead && <MentorCard mentor={cirHead} featured />}
            {faculty.map((m) => <MentorCard key={m.id} mentor={m} featured={false} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export default Mentors;
