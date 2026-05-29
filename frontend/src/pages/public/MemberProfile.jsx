import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft, GitBranch, Briefcase, Globe, BookOpen, Trophy,
  Code2, FlaskConical, Calendar, Building2, GraduationCap, Link as LinkIcon,
} from "lucide-react";
import { profileApi, researchGroupsApi, avatarUrl } from "../../lib/api";
import Avatar from "../../components/ui/Avatar";
import Badge from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";

const FACULTY_ROLES = ["Faculty", "CIR Head"];
const ALUMNI_ROLES = ["Alumni"];

export default function MemberProfile() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [group, setGroup] = useState(null);
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [alumniProfile, setAlumniProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await profileApi.get(id);
        setProfile(data);

        const fetches = [];
        if (data.research_group_id) {
          fetches.push(
            researchGroupsApi.get(data.research_group_id)
              .then((r) => setGroup(r.data))
              .catch(() => {})
          );
        }
        if (FACULTY_ROLES.includes(data.role)) {
          fetches.push(
            profileApi.getFacultyProfile(id)
              .then((r) => setFacultyProfile(r.data))
              .catch(() => {})
          );
        }
        if (ALUMNI_ROLES.includes(data.role)) {
          fetches.push(
            profileApi.getAlumniProfile(id)
              .then((r) => setAlumniProfile(r.data))
              .catch(() => {})
          );
        }
        await Promise.all(fetches);
      } catch (e) {
        if (e.response?.status === 404) setNotFound(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="bg-primary min-h-screen">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
          <Skeleton className="h-8 w-32" />
          <div className="bg-surface border border-border rounded-2xl p-8">
            <div className="flex items-start gap-6">
              <Skeleton className="w-20 h-20 rounded-full" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="bg-primary min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-light text-xl font-heading mb-2">Member not found</p>
          <Link to="/members/students" className="text-accent text-sm hover:underline">
            ← Back to Members
          </Link>
        </div>
      </div>
    );
  }

  const skills = profile.skills || [];
  const publications = profile.publications || [];
  const achievements = profile.achievements || [];
  const isFaculty = FACULTY_ROLES.includes(profile.role);
  const isAlumni = ALUMNI_ROLES.includes(profile.role);

  return (
    <div className="bg-primary min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <Link to="/members/students"
          className="inline-flex items-center gap-2 text-muted hover:text-light text-sm transition-colors">
          <ArrowLeft size={14} /> Back to Members
        </Link>

        {/* Header card */}
        <div className="bg-surface border border-border rounded-2xl p-8">
          <div className="flex items-start gap-6 flex-wrap">
            <Avatar name={profile.name || ""} image={avatarUrl(profile.avatar_path)} size="xl" role={profile.role} />
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-heading font-bold text-light">{profile.name}</h1>
              <div className="flex flex-wrap gap-2 mt-2 mb-3">
                <Badge variant="teal">{profile.role}</Badge>
                {profile.role === "CIR Head" && <Badge variant="amber">Head of CIR</Badge>}
              </div>
              {profile.position_title && (
                <p className="text-accent text-sm font-medium mb-1">{profile.position_title}</p>
              )}
              {facultyProfile?.designation && !profile.position_title && (
                <p className="text-accent text-sm font-medium mb-1">{facultyProfile.designation}</p>
              )}
              {profile.program && <p className="text-muted text-sm">{profile.program}</p>}
              {profile.batch && <p className="text-muted text-sm">Batch {profile.batch}</p>}
              {profile.bio && (
                <p className="text-muted text-sm mt-3 leading-relaxed max-w-lg">{profile.bio}</p>
              )}

              {(profile.github_url || profile.linkedin_url || profile.portfolio_url) && (
                <div className="flex gap-4 mt-4">
                  {profile.github_url && (
                    <a href={profile.github_url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1.5 text-muted hover:text-accent text-xs transition-colors">
                      <GitBranch size={13} /> GitHub
                    </a>
                  )}
                  {profile.linkedin_url && (
                    <a href={profile.linkedin_url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1.5 text-muted hover:text-accent text-xs transition-colors">
                      <Briefcase size={13} /> LinkedIn
                    </a>
                  )}
                  {profile.portfolio_url && (
                    <a href={profile.portfolio_url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1.5 text-muted hover:text-accent text-xs transition-colors">
                      <Globe size={13} /> Portfolio
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Info grid */}
          <div className="grid sm:grid-cols-3 gap-3 mt-6">
            {[
              { icon: FlaskConical, label: "Research Group", value: group?.short_name || (isFaculty ? "Faculty Supervisor" : "—") },
              { icon: Calendar, label: "Joined", value: profile.joined_date ? new Date(profile.joined_date).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "—" },
              ...(isAlumni && alumniProfile
                ? [{ icon: GraduationCap, label: "Graduated", value: alumniProfile.graduation_year || "—" }]
                : [{ icon: Building2, label: "Department", value: facultyProfile?.department || profile.program?.split(" ")[0] || "—" }]
              ),
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-primary border border-border rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Icon size={12} className="text-accent" />
                  <p className="text-muted text-xs">{label}</p>
                </div>
                <p className="text-light text-sm font-medium truncate">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Faculty extended profile */}
        {isFaculty && facultyProfile && (
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
              <Building2 size={16} className="text-accent" /> Academic Details
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {facultyProfile.department && (
                <div>
                  <p className="text-muted text-xs mb-1">Department</p>
                  <p className="text-light text-sm">{facultyProfile.department}</p>
                </div>
              )}
              {facultyProfile.designation && (
                <div>
                  <p className="text-muted text-xs mb-1">Designation</p>
                  <p className="text-light text-sm">{facultyProfile.designation}</p>
                </div>
              )}
              {facultyProfile.office && (
                <div>
                  <p className="text-muted text-xs mb-1">Office</p>
                  <p className="text-light text-sm">{facultyProfile.office}</p>
                </div>
              )}
              {facultyProfile.joining_year && (
                <div>
                  <p className="text-muted text-xs mb-1">At IIIT-A Since</p>
                  <p className="text-light text-sm">{facultyProfile.joining_year}</p>
                </div>
              )}
              {facultyProfile.research_interests && (
                <div className="sm:col-span-2">
                  <p className="text-muted text-xs mb-1">Research Interests</p>
                  <p className="text-light text-sm leading-relaxed">{facultyProfile.research_interests}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Alumni extended profile */}
        {isAlumni && alumniProfile && (
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
              <GraduationCap size={16} className="text-accent" /> Career
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {alumniProfile.graduation_year && (
                <div>
                  <p className="text-muted text-xs mb-1">Graduation Year</p>
                  <p className="text-light text-sm">{alumniProfile.graduation_year}</p>
                </div>
              )}
              {alumniProfile.company && (
                <div>
                  <p className="text-muted text-xs mb-1">Organisation</p>
                  <p className="text-light text-sm">{alumniProfile.company}</p>
                </div>
              )}
              {alumniProfile.current_position && (
                <div>
                  <p className="text-muted text-xs mb-1">Current Role</p>
                  <p className="text-light text-sm">{alumniProfile.current_position}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
              <Code2 size={16} className="text-accent" /> Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span key={s} className="bg-accent/10 text-accent border border-accent/20 px-3 py-1 rounded-full text-xs font-medium">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Research Group */}
        {group && (
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
              <FlaskConical size={16} className="text-accent" /> Research Group
            </h2>
            <Link to="/research-groups"
              className="flex items-start gap-4 hover:bg-white/[0.02] rounded-lg transition-colors p-1 -m-1">
              <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <FlaskConical size={18} className="text-accent" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-light font-semibold">{group.name}</p>
                  <Badge variant="teal">{group.short_name}</Badge>
                </div>
                <p className="text-muted text-sm">{group.description?.slice(0, 100)}…</p>
                <p className="text-muted text-xs mt-1">Supervised by {group.supervisor}</p>
              </div>
            </Link>
          </div>
        )}

        {/* Publications */}
        {publications.length > 0 && (
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
              <BookOpen size={16} className="text-accent" /> Publications
              <span className="text-muted text-xs font-normal">({publications.length})</span>
            </h2>
            <div className="space-y-3">
              {publications.map((pub, i) => (
                <div key={i} className="bg-primary border border-border rounded-xl p-4">
                  <p className="text-light font-medium text-sm">{pub.title}</p>
                  <p className="text-muted text-xs mt-1">{[pub.venue, pub.year].filter(Boolean).join(" · ")}</p>
                  {pub.authors && <p className="text-muted text-xs mt-0.5">{pub.authors}</p>}
                  {pub.url && (
                    <a href={pub.url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1 text-accent text-xs mt-2 hover:underline">
                      <LinkIcon size={11} /> View paper
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Achievements */}
        {achievements.length > 0 && (
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
              <Trophy size={16} className="text-accent" /> Achievements
              <span className="text-muted text-xs font-normal">({achievements.length})</span>
            </h2>
            <div className="space-y-3">
              {achievements.map((ach, i) => (
                <div key={i} className="bg-primary border border-border rounded-xl p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-light font-medium text-sm">{ach.title}</p>
                      {ach.description && <p className="text-muted text-xs mt-1 leading-relaxed">{ach.description}</p>}
                    </div>
                    {ach.date && <Badge variant="gray">{ach.date}</Badge>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {skills.length === 0 && publications.length === 0 && achievements.length === 0 && !profile.bio
          && !facultyProfile && !alumniProfile && (
          <div className="bg-surface border border-border rounded-xl p-8 text-center">
            <p className="text-muted text-sm">This member hasn&apos;t filled out their full profile yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
