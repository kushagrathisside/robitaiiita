import { useState, useRef, useEffect } from "react";
import {
  Edit2, Save, X, Camera, Plus, Trash2,
  Mail, Calendar, FlaskConical, GitBranch, Briefcase, Globe,
  BookOpen, Trophy, Code2, Link, Building2, GraduationCap,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { profileApi, publicationsApi, achievementsApi, researchGroupsApi, avatarUrl } from "../../lib/api";
import api from "../../lib/api";
import Badge from "../../components/ui/Badge";
import Avatar from "../../components/ui/Avatar";
import { useToast } from "../../components/ui/Toast";

const FACULTY_ROLES = ["Faculty", "CIR Head"];
const ALUMNI_ROLES = ["Alumni"];

function buildTabs(role) {
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "bio", label: "Bio & Links" },
    { id: "publications", label: "Publications" },
    { id: "achievements", label: "Achievements" },
  ];
  if (FACULTY_ROLES.includes(role)) tabs.push({ id: "faculty", label: "Faculty Profile" });
  if (ALUMNI_ROLES.includes(role)) tabs.push({ id: "alumni", label: "Career" });
  return tabs;
}

const inp = "w-full bg-primary border border-border rounded-lg px-3 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";
const labelCls = "block text-muted text-xs mb-1.5";

function PubForm({ pub, onChange, onSave, onCancel, saving }) {
  return (
    <div className="bg-primary border border-accent/30 rounded-xl p-4 space-y-3">
      <input value={pub.title || ""} onChange={(e) => onChange({ ...pub, title: e.target.value })}
        placeholder="Title *" className={inp} />
      <div className="grid grid-cols-2 gap-3">
        <input value={pub.venue || ""} onChange={(e) => onChange({ ...pub, venue: e.target.value })}
          placeholder="Venue / Journal" className={inp} />
        <input type="number" value={pub.year || ""} onChange={(e) => onChange({ ...pub, year: e.target.value ? parseInt(e.target.value) : null })}
          placeholder="Year" className={inp} />
      </div>
      <input value={pub.authors || ""} onChange={(e) => onChange({ ...pub, authors: e.target.value })}
        placeholder="Authors" className={inp} />
      <input value={pub.url || ""} onChange={(e) => onChange({ ...pub, url: e.target.value })}
        placeholder="DOI / URL" className={inp} />
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="text-muted text-xs border border-border px-3 py-1.5 rounded-lg hover:text-light">Cancel</button>
        <button onClick={onSave} disabled={saving} className="text-primary bg-accent text-xs px-3 py-1.5 rounded-lg hover:bg-accent/90 disabled:opacity-60">
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}

function AchForm({ ach, onChange, onSave, onCancel, saving }) {
  return (
    <div className="bg-primary border border-accent/30 rounded-xl p-4 space-y-3">
      <input value={ach.title || ""} onChange={(e) => onChange({ ...ach, title: e.target.value })}
        placeholder="Title *" className={inp} />
      <input value={ach.date || ""} onChange={(e) => onChange({ ...ach, date: e.target.value })}
        placeholder="Date (YYYY-MM-DD)" className={inp} />
      <textarea value={ach.description || ""} onChange={(e) => onChange({ ...ach, description: e.target.value })}
        placeholder="Description" rows={2} className={`${inp} resize-none`} />
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="text-muted text-xs border border-border px-3 py-1.5 rounded-lg hover:text-light">Cancel</button>
        <button onClick={onSave} disabled={saving} className="text-primary bg-accent text-xs px-3 py-1.5 rounded-lg hover:bg-accent/90 disabled:opacity-60">
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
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
  const [group, setGroup] = useState(null);

  const [pubs, setPubs] = useState([]);
  const [achs, setAchs] = useState([]);
  const [newPub, setNewPub] = useState(null);
  const [newAch, setNewAch] = useState(null);
  const [itemSaving, setItemSaving] = useState(false);
  const [doiInput, setDoiInput] = useState("");
  const [doiLoading, setDoiLoading] = useState(false);

  // Faculty extension profile
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [facultyForm, setFacultyForm] = useState({ department: "", designation: "", office: "", research_interests: "", joining_year: "" });
  const [editingFaculty, setEditingFaculty] = useState(false);
  const [savingFaculty, setSavingFaculty] = useState(false);

  // Alumni extension profile
  const [alumniProfile, setAlumniProfile] = useState(null);
  const [alumniForm, setAlumniForm] = useState({ graduation_year: "", company: "", current_position: "" });
  const [editingAlumni, setEditingAlumni] = useState(false);
  const [savingAlumni, setSavingAlumni] = useState(false);

  const isFaculty = FACULTY_ROLES.includes(user?.role);
  const isAlumni = ALUMNI_ROLES.includes(user?.role);

  const makeForm = () => ({
    bio: user?.bio || "",
    skills: (user?.skills || []).join(", "),
    github_url: user?.github_url || "",
    linkedin_url: user?.linkedin_url || "",
    portfolio_url: user?.portfolio_url || "",
  });
  const [form, setForm] = useState(makeForm);

  useEffect(() => {
    if (!user) return;
    if (user.research_group_id) {
      researchGroupsApi.get(user.research_group_id).then((r) => setGroup(r.data)).catch(() => {});
    }
    publicationsApi.list(user.id).then((r) => setPubs(r.data)).catch(() => {});
    achievementsApi.list(user.id).then((r) => setAchs(r.data)).catch(() => {});
    if (isFaculty) {
      profileApi.getFacultyProfile(user.id)
        .then((r) => {
          setFacultyProfile(r.data);
          setFacultyForm({
            department: r.data.department || "",
            designation: r.data.designation || "",
            office: r.data.office || "",
            research_interests: r.data.research_interests || "",
            joining_year: r.data.joining_year || "",
          });
        })
        .catch(() => {});
    }
    if (isAlumni) {
      profileApi.getAlumniProfile(user.id)
        .then((r) => {
          setAlumniProfile(r.data);
          setAlumniForm({
            graduation_year: r.data.graduation_year || "",
            company: r.data.company || "",
            current_position: r.data.current_position || "",
          });
        })
        .catch(() => {});
    }
  }, [user]);

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        bio: form.bio || null,
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        github_url: form.github_url || null,
        linkedin_url: form.linkedin_url || null,
        portfolio_url: form.portfolio_url || null,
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
    try {
      const { data } = await profileApi.uploadAvatar(file);
      if (setUser) setUser((prev) => ({ ...prev, avatar_path: data.avatar_path }));
      addToast("Avatar updated.", "success");
    } catch {
      addToast("Failed to upload avatar.", "error");
    }
  }

  async function importFromDoi() {
    if (!doiInput.trim()) return;
    setDoiLoading(true);
    try {
      const res = await api.get("/api/publications/import-doi", { params: { doi: doiInput.trim() } });
      setNewPub(res.data);
      setDoiInput("");
    } catch {
      addToast("DOI not found or CrossRef unavailable. Fill in manually.", "error");
      setNewPub({ title: "", venue: "", year: null, url: doiInput.trim(), authors: "" });
    } finally {
      setDoiLoading(false);
    }
  }

  async function savePub() {
    if (!newPub?.title) { addToast("Title is required", "error"); return; }
    setItemSaving(true);
    try {
      const res = await publicationsApi.create(newPub);
      setPubs((prev) => [res.data, ...prev]);
      setNewPub(null);
    } catch { addToast("Failed to save publication", "error"); }
    finally { setItemSaving(false); }
  }

  async function deletePub(id) {
    try {
      await publicationsApi.delete(id);
      setPubs((prev) => prev.filter((p) => p.id !== id));
    } catch { addToast("Failed to delete", "error"); }
  }

  async function saveAch() {
    if (!newAch?.title) { addToast("Title is required", "error"); return; }
    setItemSaving(true);
    try {
      const res = await achievementsApi.create(newAch);
      setAchs((prev) => [res.data, ...prev]);
      setNewAch(null);
    } catch { addToast("Failed to save achievement", "error"); }
    finally { setItemSaving(false); }
  }

  async function deleteAch(id) {
    try {
      await achievementsApi.delete(id);
      setAchs((prev) => prev.filter((a) => a.id !== id));
    } catch { addToast("Failed to delete", "error"); }
  }

  async function handleSaveFaculty(e) {
    e.preventDefault();
    setSavingFaculty(true);
    try {
      const payload = {};
      Object.entries(facultyForm).forEach(([k, v]) => { payload[k] = v || null; });
      const { data } = await profileApi.updateMyFacultyProfile(payload);
      setFacultyProfile(data);
      setEditingFaculty(false);
      addToast("Faculty profile saved.", "success");
    } catch {
      addToast("Failed to save faculty profile.", "error");
    } finally {
      setSavingFaculty(false);
    }
  }

  async function handleSaveAlumni(e) {
    e.preventDefault();
    setSavingAlumni(true);
    try {
      const payload = {};
      Object.entries(alumniForm).forEach(([k, v]) => { payload[k] = v || null; });
      const { data } = await profileApi.updateMyAlumniProfile(payload);
      setAlumniProfile(data);
      setEditingAlumni(false);
      addToast("Career profile saved.", "success");
    } catch {
      addToast("Failed to save career profile.", "error");
    } finally {
      setSavingAlumni(false);
    }
  }

  const displaySkills = editing
    ? form.skills.split(",").map((s) => s.trim()).filter(Boolean)
    : (user?.skills || []);

  const TABS = buildTabs(user?.role);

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
              {user?.batch && <p className="text-muted text-sm">Batch {user.batch}</p>}
              {user?.bio && <p className="text-muted text-sm mt-2 max-w-sm leading-relaxed">{user.bio}</p>}
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            {editing ? (
              <>
                <button onClick={() => { setEditing(false); setForm(makeForm()); }}
                  className="flex items-center gap-2 border border-border text-muted px-4 py-2 rounded-lg text-sm hover:text-light transition-colors">
                  <X size={14} /> Cancel
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors shadow-teal-glow disabled:opacity-60">
                  <Save size={14} /> {saving ? "Saving…" : "Save"}
                </button>
              </>
            ) : (
              <button onClick={() => setEditing(true)}
                className="flex items-center gap-2 border border-border text-muted px-4 py-2 rounded-lg text-sm hover:border-accent/40 hover:text-light transition-colors">
                <Edit2 size={14} /> Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
          {[
            { icon: Mail, label: "Email", value: user?.email },
            { icon: FlaskConical, label: "Research Group", value: group?.short_name || "—" },
            { icon: Calendar, label: "Joined", value: user?.joined_date ? new Date(user.joined_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "—" },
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
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 bg-surface border border-border rounded-xl p-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all
              ${tab === t.id ? "bg-accent/10 text-accent" : "text-muted hover:text-light"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Overview ── */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="bg-surface border border-border rounded-xl p-6">
            <h3 className="font-heading font-semibold text-light mb-4 flex items-center gap-2">
              <Code2 size={16} className="text-accent" /> Skills
            </h3>
            {editing ? (
              <div>
                <label className={labelCls}>Comma-separated list</label>
                <input value={form.skills} onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
                  placeholder="Python, ROS2, PyTorch, OpenCV..." className={inp} />
              </div>
            ) : displaySkills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {displaySkills.map((s) => (
                  <span key={s} className="bg-accent/10 text-accent border border-accent/20 px-3 py-1 rounded-full text-xs font-medium">{s}</span>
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
              <p className="text-light font-semibold">{group.name}</p>
              <p className="text-muted text-sm mt-1">Supervised by {group.supervisor}</p>
              <p className="text-muted text-sm">{group.member_count} members · Formed {group.formed}</p>
            </div>
          )}
        </div>
      )}

      {/* ── Bio & Links ── */}
      {tab === "bio" && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-5">
          <h3 className="font-heading font-semibold text-light">Bio & Links</h3>
          {editing ? (
            <>
              <div>
                <label className={labelCls}>Bio (max 600 characters)</label>
                <textarea value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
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
                    <input value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                      placeholder={placeholder} className={`${inp} pl-9`} />
                  </div>
                </div>
              ))}
            </>
          ) : (
            <>
              {user?.bio
                ? <p className="text-muted text-sm leading-relaxed">{user.bio}</p>
                : <p className="text-muted text-sm">No bio yet. Click Edit Profile to add one.</p>}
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

      {/* ── Publications ── */}
      {tab === "publications" && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-light flex items-center gap-2">
              <BookOpen size={16} className="text-accent" /> Publications
            </h3>
            {!newPub && (
              <div className="flex items-center gap-2">
                <input
                  value={doiInput}
                  onChange={(e) => setDoiInput(e.target.value)}
                  placeholder="Paste DOI to import…"
                  className="bg-primary border border-border rounded-lg px-2 py-1.5 text-xs text-light focus:outline-none focus:border-accent w-44"
                  onKeyDown={(e) => e.key === "Enter" && importFromDoi()}
                />
                <button onClick={importFromDoi} disabled={doiLoading}
                  className="text-accent text-xs border border-accent/30 px-2 py-1.5 rounded-lg hover:bg-accent/10 disabled:opacity-60">
                  {doiLoading ? "…" : "Import"}
                </button>
                <button onClick={() => setNewPub({ title: "", venue: "", year: null, url: "", authors: "" })}
                  className="flex items-center gap-1 text-muted text-xs border border-border px-2 py-1.5 rounded-lg hover:text-light">
                  <Plus size={12} /> Manual
                </button>
              </div>
            )}
          </div>
          {newPub && (
            <PubForm pub={newPub} onChange={setNewPub} saving={itemSaving}
              onSave={savePub} onCancel={() => setNewPub(null)} />
          )}
          {pubs.length === 0 && !newPub
            ? <p className="text-muted text-sm text-center py-6">No publications yet.</p>
            : pubs.map((pub) => (
              <div key={pub.id} className="bg-primary border border-border rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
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
                  <button onClick={() => deletePub(pub.id)} className="text-muted hover:text-red-400 transition-colors flex-shrink-0">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          }
        </div>
      )}

      {/* ── Achievements ── */}
      {tab === "achievements" && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-light flex items-center gap-2">
              <Trophy size={16} className="text-accent" /> Achievements
            </h3>
            {!newAch && (
              <button onClick={() => setNewAch({ title: "", date: "", description: "" })}
                className="flex items-center gap-1.5 text-accent text-xs border border-accent/30 px-3 py-1.5 rounded-lg hover:bg-accent/10 transition-colors">
                <Plus size={13} /> Add
              </button>
            )}
          </div>
          {newAch && (
            <AchForm ach={newAch} onChange={setNewAch} saving={itemSaving}
              onSave={saveAch} onCancel={() => setNewAch(null)} />
          )}
          {achs.length === 0 && !newAch
            ? <p className="text-muted text-sm text-center py-6">No achievements yet.</p>
            : achs.map((ach) => (
              <div key={ach.id} className="bg-primary border border-border rounded-xl p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-light font-medium text-sm">{ach.title}</p>
                    {ach.description && <p className="text-muted text-xs mt-1 leading-relaxed">{ach.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {ach.date && <Badge variant="gray">{ach.date}</Badge>}
                    <button onClick={() => deleteAch(ach.id)} className="text-muted hover:text-red-400 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          }
        </div>
      )}

      {/* ── Faculty Profile ── */}
      {tab === "faculty" && isFaculty && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-light flex items-center gap-2">
              <Building2 size={16} className="text-accent" /> Faculty Details
            </h3>
            {!editingFaculty && (
              <button onClick={() => setEditingFaculty(true)}
                className="flex items-center gap-2 border border-border text-muted px-3 py-1.5 rounded-lg text-xs hover:border-accent/40 hover:text-light transition-colors">
                <Edit2 size={12} /> Edit
              </button>
            )}
          </div>
          {editingFaculty ? (
            <form onSubmit={handleSaveFaculty} className="space-y-4">
              {[
                { key: "department", label: "Department", placeholder: "e.g. Computer Science & Engineering" },
                { key: "designation", label: "Designation", placeholder: "e.g. Professor, Associate Professor" },
                { key: "office", label: "Office", placeholder: "e.g. Room 204, Block C" },
                { key: "joining_year", label: "At IIIT-A Since (year)", placeholder: "e.g. 2005" },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className={labelCls}>{label}</label>
                  <input value={facultyForm[key]} onChange={(e) => setFacultyForm((f) => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder} className={inp} />
                </div>
              ))}
              <div>
                <label className={labelCls}>Research Interests</label>
                <textarea value={facultyForm.research_interests}
                  onChange={(e) => setFacultyForm((f) => ({ ...f, research_interests: e.target.value }))}
                  rows={3} placeholder="Robotics, Machine Learning, Computer Vision…"
                  className={`${inp} resize-none`} />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setEditingFaculty(false)}
                  className="flex items-center gap-2 border border-border text-muted px-4 py-2 rounded-lg text-sm hover:text-light transition-colors">
                  <X size={14} /> Cancel
                </button>
                <button type="submit" disabled={savingFaculty}
                  className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors shadow-teal-glow disabled:opacity-60">
                  <Save size={14} /> {savingFaculty ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          ) : facultyProfile ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { label: "Department", value: facultyProfile.department },
                { label: "Designation", value: facultyProfile.designation },
                { label: "Office", value: facultyProfile.office },
                { label: "At IIIT-A Since", value: facultyProfile.joining_year },
              ].map(({ label, value }) => value && (
                <div key={label}>
                  <p className="text-muted text-xs mb-1">{label}</p>
                  <p className="text-light text-sm">{value}</p>
                </div>
              ))}
              {facultyProfile.research_interests && (
                <div className="sm:col-span-2">
                  <p className="text-muted text-xs mb-1">Research Interests</p>
                  <p className="text-light text-sm leading-relaxed">{facultyProfile.research_interests}</p>
                </div>
              )}
              {!facultyProfile.department && !facultyProfile.designation && !facultyProfile.research_interests && (
                <p className="text-muted text-sm sm:col-span-2">No faculty details added yet. Click Edit to fill them in.</p>
              )}
            </div>
          ) : (
            <p className="text-muted text-sm">Click Edit to add your faculty details.</p>
          )}
        </div>
      )}

      {/* ── Alumni / Career ── */}
      {tab === "alumni" && isAlumni && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-light flex items-center gap-2">
              <GraduationCap size={16} className="text-accent" /> Career Details
            </h3>
            {!editingAlumni && (
              <button onClick={() => setEditingAlumni(true)}
                className="flex items-center gap-2 border border-border text-muted px-3 py-1.5 rounded-lg text-xs hover:border-accent/40 hover:text-light transition-colors">
                <Edit2 size={12} /> Edit
              </button>
            )}
          </div>
          {editingAlumni ? (
            <form onSubmit={handleSaveAlumni} className="space-y-4">
              {[
                { key: "graduation_year", label: "Graduation Year", placeholder: "e.g. 2022" },
                { key: "company", label: "Organisation / Company", placeholder: "e.g. Google, IISc, Startup" },
                { key: "current_position", label: "Current Role / Position", placeholder: "e.g. Software Engineer, PhD Researcher" },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className={labelCls}>{label}</label>
                  <input value={alumniForm[key]} onChange={(e) => setAlumniForm((f) => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder} className={inp} />
                </div>
              ))}
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setEditingAlumni(false)}
                  className="flex items-center gap-2 border border-border text-muted px-4 py-2 rounded-lg text-sm hover:text-light transition-colors">
                  <X size={14} /> Cancel
                </button>
                <button type="submit" disabled={savingAlumni}
                  className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors shadow-teal-glow disabled:opacity-60">
                  <Save size={14} /> {savingAlumni ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          ) : alumniProfile ? (
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { label: "Graduation Year", value: alumniProfile.graduation_year },
                { label: "Organisation", value: alumniProfile.company },
                { label: "Current Role", value: alumniProfile.current_position },
              ].map(({ label, value }) => value && (
                <div key={label}>
                  <p className="text-muted text-xs mb-1">{label}</p>
                  <p className="text-light text-sm">{value}</p>
                </div>
              ))}
              {!alumniProfile.graduation_year && !alumniProfile.company && !alumniProfile.current_position && (
                <p className="text-muted text-sm sm:col-span-3">No career details added yet. Click Edit to fill them in.</p>
              )}
            </div>
          ) : (
            <p className="text-muted text-sm">Click Edit to add your career details.</p>
          )}
        </div>
      )}
    </div>
  );
}
