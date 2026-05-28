import { useState, useRef } from "react";
import {
  Edit2, Save, X, Camera, Plus, Trash2,
  Mail, Calendar, FlaskConical, GitBranch, Briefcase, Globe,
  BookOpen, Trophy, Code2, Link,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { profileApi, avatarUrl } from "../../lib/api";
import { researchGroups } from "../../data/researchGroups";
import Badge from "../../components/ui/Badge";
import Avatar from "../../components/ui/Avatar";
import { useToast } from "../../components/ui/Toast";

const USE_MOCK = !import.meta.env.VITE_API_URL;

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "bio", label: "Bio & Links" },
  { id: "publications", label: "Publications" },
  { id: "achievements", label: "Achievements" },
];

const inp = "w-full bg-primary border border-border rounded-lg px-3 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";
const labelCls = "block text-muted text-xs mb-1.5";

function PubRow({ pub, onChange, onRemove }) {
  return (
    <div className="bg-primary border border-border rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-accent font-medium uppercase tracking-wide">Publication</p>
        <button onClick={onRemove} className="text-muted hover:text-red-400 transition-colors">
          <Trash2 size={14} />
        </button>
      </div>
      <input value={pub.title} onChange={(e) => onChange({ ...pub, title: e.target.value })}
        placeholder="Title *" className={inp} />
      <div className="grid grid-cols-2 gap-3">
        <input value={pub.venue || ""} onChange={(e) => onChange({ ...pub, venue: e.target.value })}
          placeholder="Venue / Journal" className={inp} />
        <input value={pub.year || ""} onChange={(e) => onChange({ ...pub, year: e.target.value })}
          placeholder="Year" className={inp} />
      </div>
      <input value={pub.authors || ""} onChange={(e) => onChange({ ...pub, authors: e.target.value })}
        placeholder="Authors" className={inp} />
      <input value={pub.url || ""} onChange={(e) => onChange({ ...pub, url: e.target.value })}
        placeholder="DOI / URL" className={inp} />
    </div>
  );
}

function AchRow({ ach, onChange, onRemove }) {
  return (
    <div className="bg-primary border border-border rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-accent font-medium uppercase tracking-wide">Achievement</p>
        <button onClick={onRemove} className="text-muted hover:text-red-400 transition-colors">
          <Trash2 size={14} />
        </button>
      </div>
      <input value={ach.title} onChange={(e) => onChange({ ...ach, title: e.target.value })}
        placeholder="Title *" className={inp} />
      <input value={ach.date || ""} onChange={(e) => onChange({ ...ach, date: e.target.value })}
        placeholder="Date (YYYY-MM-DD)" className={inp} />
      <textarea value={ach.description || ""} onChange={(e) => onChange({ ...ach, description: e.target.value })}
        placeholder="Description" rows={2} className={`${inp} resize-none`} />
    </div>
  );
}

export default function MyProfile() {
  const { user, setUser } = useAuth();
  const addToast = useToast();
  const fileRef = useRef(null);

  const [tab, setTab] = useState("overview");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const group = researchGroups.find(
    (g) => g.id === (user?.researchGroupId || user?.research_group_id)
  );

  const makeForm = () => ({
    bio: user?.bio || "",
    skills: (user?.skills || []).join(", "),
    github_url: user?.github_url || "",
    linkedin_url: user?.linkedin_url || "",
    portfolio_url: user?.portfolio_url || "",
    publications: user?.publications || [],
    achievements: user?.achievements || [],
  });

  const [form, setForm] = useState(makeForm);

  function resetForm() { setForm(makeForm()); }

  async function handleSave() {
    if (USE_MOCK) {
      addToast("Profile saved (mock mode).", "success");
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        bio: form.bio || null,
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        github_url: form.github_url || null,
        linkedin_url: form.linkedin_url || null,
        portfolio_url: form.portfolio_url || null,
        publications: form.publications,
        achievements: form.achievements,
      };
      const { data } = await profileApi.updateMe(payload);
      if (setUser) setUser((prev) => ({ ...prev, ...data }));
      addToast("Profile updated.", "success");
      setEditing(false);
    } catch {
      addToast("Failed to save profile.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (USE_MOCK) { addToast("Avatar updated (mock mode).", "success"); return; }
    try {
      const { data } = await profileApi.uploadAvatar(file);
      if (setUser) setUser((prev) => ({ ...prev, avatar_path: data.avatar_path }));
      addToast("Avatar updated.", "success");
    } catch {
      addToast("Failed to upload avatar.", "error");
    }
  }

  const displaySkills = editing
    ? form.skills.split(",").map((s) => s.trim()).filter(Boolean)
    : (user?.skills || []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header card */}
      <div className="bg-surface border border-border rounded-2xl p-8">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex items-start gap-6">
            <div className="relative group flex-shrink-0">
              <Avatar name={user?.name || ""} image={avatarUrl(user?.avatar_path)} size="xl" role={user?.role} />
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
              >
                <Camera size={18} className="text-white" />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>

            <div>
              <h2 className="text-2xl font-heading font-bold text-light">{user?.name}</h2>
              <Badge variant="teal" className="mt-2 mb-3">{user?.role}</Badge>
              <p className="text-muted text-sm">{user?.program}</p>
              <p className="text-muted text-sm">Batch {user?.batch}</p>
              {user?.bio && <p className="text-muted text-sm mt-2 max-w-sm leading-relaxed">{user.bio}</p>}
            </div>
          </div>

          <div className="flex gap-2 flex-shrink-0">
            {editing ? (
              <>
                <button
                  onClick={() => { setEditing(false); resetForm(); }}
                  className="flex items-center gap-2 border border-border text-muted px-4 py-2 rounded-lg text-sm hover:text-light transition-colors"
                >
                  <X size={14} /> Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors shadow-teal-glow disabled:opacity-60"
                >
                  <Save size={14} /> {saving ? "Saving…" : "Save"}
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-2 border border-border text-muted px-4 py-2 rounded-lg text-sm hover:border-accent/40 hover:text-light transition-colors"
              >
                <Edit2 size={14} /> Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Quick stats row */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
          {[
            { icon: Mail, label: "Email", value: user?.email },
            { icon: FlaskConical, label: "Research Group", value: group?.shortName || "—" },
            { icon: Calendar, label: "Joined", value: user?.joined_date ? new Date(user.joined_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "Aug 2023" },
            { icon: Code2, label: "Program", value: user?.program?.replace("M.Tech ", "") || "—" },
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

        {/* Social links (read-only display) */}
        {(user?.github_url || user?.linkedin_url || user?.portfolio_url) && !editing && (
          <div className="flex gap-4 mt-4 pt-4 border-t border-border">
            {user.github_url && (
              <a href={user.github_url} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 text-muted hover:text-accent text-xs transition-colors">
                <GitBranch size={13} /> GitHub
              </a>
            )}
            {user.linkedin_url && (
              <a href={user.linkedin_url} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 text-muted hover:text-accent text-xs transition-colors">
                <Briefcase size={13} /> LinkedIn
              </a>
            )}
            {user.portfolio_url && (
              <a href={user.portfolio_url} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 text-muted hover:text-accent text-xs transition-colors">
                <Globe size={13} /> Portfolio
              </a>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface border border-border rounded-xl p-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all
              ${tab === t.id ? "bg-accent/10 text-accent" : "text-muted hover:text-light"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Overview ── */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="bg-surface border border-border rounded-xl p-6">
            <h3 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
              <Code2 size={16} className="text-accent" /> Skills
            </h3>
            {editing ? (
              <div>
                <label className={labelCls}>Comma-separated list</label>
                <input value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  placeholder="Python, ROS2, PyTorch, OpenCV..." className={inp} />
              </div>
            ) : displaySkills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {displaySkills.map((s) => (
                  <span key={s} className="bg-accent/10 text-accent border border-accent/20 px-3 py-1 rounded-full text-xs font-medium">
                    {s}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-muted text-sm">No skills listed yet. Click Edit Profile to add.</p>
            )}
          </div>

          {group && (
            <div className="bg-surface border border-border rounded-xl p-6">
              <h3 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
                <FlaskConical size={16} className="text-accent" /> Research Group
              </h3>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FlaskConical size={18} className="text-accent" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-light font-semibold">{group.name}</p>
                    <Badge variant="teal">{group.shortName}</Badge>
                  </div>
                  <p className="text-muted text-sm">Supervised by {group.supervisor}</p>
                  <p className="text-muted text-sm">Led by {group.lead?.name}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Bio & Links ── */}
      {tab === "bio" && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-5">
          <h3 className="font-heading font-semibold text-light">Bio & Links</h3>
          {editing ? (
            <>
              <div>
                <label className={labelCls}>Bio (max 600 characters)</label>
                <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  rows={4} maxLength={600} placeholder="Tell the world about your research interests..."
                  className={`${inp} resize-none`} />
                <p className="text-muted text-xs mt-1 text-right">{form.bio.length}/600</p>
              </div>
              {[
                { key: "github_url", label: "GitHub URL", icon: GitBranch, placeholder: "https://github.com/username" },
                { key: "linkedin_url", label: "LinkedIn URL", icon: Briefcase, placeholder: "https://linkedin.com/in/username" },
                { key: "portfolio_url", label: "Portfolio / Website", icon: Globe, placeholder: "https://yoursite.com" },
              ].map(({ key, label, icon: Icon, placeholder }) => (
                <div key={key}>
                  <label className={labelCls}>{label}</label>
                  <div className="relative">
                    <Icon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <input value={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      placeholder={placeholder} className={`${inp} pl-9`} />
                  </div>
                </div>
              ))}
            </>
          ) : (
            <>
              {user?.bio
                ? <p className="text-muted text-sm leading-relaxed">{user.bio}</p>
                : <p className="text-muted text-sm">No bio yet. Click Edit Profile to add one.</p>
              }
              <div className="space-y-2 pt-2">
                {[
                  { url: user?.github_url, icon: GitBranch, label: "GitHub" },
                  { url: user?.linkedin_url, icon: Briefcase, label: "LinkedIn" },
                  { url: user?.portfolio_url, icon: Globe, label: "Portfolio" },
                ].map(({ url, icon: Icon, label }) =>
                  url ? (
                    <a key={label} href={url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 text-muted hover:text-accent text-sm transition-colors">
                      <Icon size={14} /> <span className="truncate">{url}</span>
                    </a>
                  ) : null
                )}
                {!user?.github_url && !user?.linkedin_url && !user?.portfolio_url && (
                  <p className="text-muted text-sm">No links added yet.</p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Tab: Publications ── */}
      {tab === "publications" && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-light flex items-center gap-2">
              <BookOpen size={16} className="text-accent" /> Publications
            </h3>
            {editing && (
              <button
                onClick={() => setForm({ ...form, publications: [...form.publications, { title: "", venue: "", year: "", url: "", authors: "" }] })}
                className="flex items-center gap-1.5 text-accent text-xs border border-accent/30 px-3 py-1.5 rounded-lg hover:bg-accent/10 transition-colors">
                <Plus size={13} /> Add
              </button>
            )}
          </div>
          {editing ? (
            form.publications.length === 0
              ? <p className="text-muted text-sm text-center py-6">No publications yet. Click Add.</p>
              : <div className="space-y-3">
                  {form.publications.map((pub, i) => (
                    <PubRow key={i} pub={pub}
                      onChange={(u) => { const n = [...form.publications]; n[i] = u; setForm({ ...form, publications: n }); }}
                      onRemove={() => setForm({ ...form, publications: form.publications.filter((_, j) => j !== i) })} />
                  ))}
                </div>
          ) : (
            (user?.publications || []).length === 0
              ? <p className="text-muted text-sm text-center py-6">No publications listed yet.</p>
              : <div className="space-y-3">
                  {(user.publications).map((pub, i) => (
                    <div key={i} className="bg-primary border border-border rounded-xl p-4">
                      <p className="text-light font-medium text-sm">{pub.title}</p>
                      <p className="text-muted text-xs mt-1">{[pub.venue, pub.year].filter(Boolean).join(" · ")}</p>
                      {pub.authors && <p className="text-muted text-xs mt-0.5">{pub.authors}</p>}
                      {pub.url && (
                        <a href={pub.url} target="_blank" rel="noreferrer"
                          className="flex items-center gap-1 text-accent text-xs mt-2 hover:underline">
                          <Link size={11} /> View paper
                        </a>
                      )}
                    </div>
                  ))}
                </div>
          )}
        </div>
      )}

      {/* ── Tab: Achievements ── */}
      {tab === "achievements" && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-light flex items-center gap-2">
              <Trophy size={16} className="text-accent" /> Achievements
            </h3>
            {editing && (
              <button
                onClick={() => setForm({ ...form, achievements: [...form.achievements, { title: "", date: "", description: "" }] })}
                className="flex items-center gap-1.5 text-accent text-xs border border-accent/30 px-3 py-1.5 rounded-lg hover:bg-accent/10 transition-colors">
                <Plus size={13} /> Add
              </button>
            )}
          </div>
          {editing ? (
            form.achievements.length === 0
              ? <p className="text-muted text-sm text-center py-6">No achievements yet. Click Add.</p>
              : <div className="space-y-3">
                  {form.achievements.map((ach, i) => (
                    <AchRow key={i} ach={ach}
                      onChange={(u) => { const n = [...form.achievements]; n[i] = u; setForm({ ...form, achievements: n }); }}
                      onRemove={() => setForm({ ...form, achievements: form.achievements.filter((_, j) => j !== i) })} />
                  ))}
                </div>
          ) : (
            (user?.achievements || []).length === 0
              ? <p className="text-muted text-sm text-center py-6">No achievements listed yet.</p>
              : <div className="space-y-3">
                  {(user.achievements).map((ach, i) => (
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
          )}
        </div>
      )}
    </div>
  );
}
