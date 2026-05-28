// Research Group Space — tabbed view with overview, projects, members, updates, resources.
import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ChevronDown, ChevronUp, Upload, FileText, UserPlus, Trash2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { membersApi } from "../../lib/api";
import { researchGroups } from "../../data/researchGroups";
import { members } from "../../data/members";
import { portalResources } from "../../data/portalResources";
import Badge from "../../components/ui/Badge";
import Avatar from "../../components/ui/Avatar";
import Modal from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { usePermission } from "../../hooks/usePermission";

const USE_MOCK = !import.meta.env.VITE_API_URL;

const placeholderProjects = [
  { id: "p1", name: "Gesture Recognition Dataset v2", desc: "Building a culturally-aware ISL gesture dataset.", status: "Active", members: 3 },
  { id: "p2", name: "Emotion-Aware HRI Controller", desc: "Real-time emotion detection for adaptive robot behavior.", status: "Active", members: 4 },
  { id: "p3", name: "HRIRA Extension — Multi-user Tracking", desc: "Extending HRIRA to support simultaneous multi-user sessions.", status: "Paused", members: 2 },
];

const pastUpdates = [
  { id: "u1", month: "January 2025", summary: "Completed Phase 1 of gesture dataset collection. Started model training pipeline.", submitted: "Feb 1, 2025" },
  { id: "u2", month: "December 2024", summary: "Literature review on affective computing completed. Designed emotion detection module architecture.", submitted: "Jan 3, 2025" },
];

function InviteModal({ isOpen, onClose, groupId }) {
  const addToast = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (USE_MOCK) {
      addToast(`Invite sent to ${email} (mock mode).`, "success");
      setEmail("");
      onClose();
      return;
    }
    setLoading(true);
    try {
      await membersApi.invite({ email, research_group_id: groupId });
      addToast(`${email} added to your research group.`, "success");
      setEmail("");
      onClose();
    } catch (err) {
      addToast(err.response?.data?.detail || "Could not add member.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Invite Member to Group">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-muted text-xs mb-1.5">Member Email (must have an account)</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="member@iiita.ac.in"
            className="w-full bg-primary border border-border rounded-lg px-3 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <p className="text-muted text-xs">The user must already have a Robita account. Contact Admin if they don't.</p>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-accent text-primary font-semibold py-2.5 rounded-lg hover:bg-accent/90 transition-colors shadow-teal-glow disabled:opacity-60"
        >
          {loading ? "Adding…" : "Add to Group"}
        </button>
      </form>
    </Modal>
  );
}

function UpdateModal({ isOpen, onClose }) {
  const addToast = useToast();
  const [form, setForm] = useState({ summary: "", projects: "", memberCount: "", developments: "", goals: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    onClose();
    addToast("Monthly update submitted successfully!", "success");
  };

  const ta = "w-full bg-primary border border-border rounded-lg px-3 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors resize-none";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Submit Monthly Update" maxWidth="max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {[
          { key: "summary", label: "Summary of Progress *", placeholder: "What did your group accomplish this month?", rows: 3 },
          { key: "projects", label: "Active Projects Update", placeholder: "Status of each active project...", rows: 3 },
          { key: "developments", label: "Notable Developments", placeholder: "Key findings, publications, milestones...", rows: 2 },
          { key: "goals", label: "Next Month Goals", placeholder: "What will your group focus on next month?", rows: 2 },
        ].map(({ key, label, placeholder, rows }) => (
          <div key={key}>
            <label className="block text-muted text-xs mb-1.5">{label}</label>
            <textarea required={key === "summary"} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} rows={rows} placeholder={placeholder} className={ta} />
          </div>
        ))}
        <div>
          <label className="block text-muted text-xs mb-1.5">Active Member Count</label>
          <input value={form.memberCount} onChange={(e) => setForm({ ...form, memberCount: e.target.value })} placeholder="Number of active members" className="w-full bg-primary border border-border rounded-lg px-3 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors" />
        </div>
        <button type="submit" className="w-full bg-accent text-primary font-semibold py-2.5 rounded-lg hover:bg-accent/90 transition-colors shadow-teal-glow">
          Submit Update
        </button>
      </form>
    </Modal>
  );
}

function UpdateAccordion({ update }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-primary border border-border rounded-xl overflow-hidden">
      <button onClick={() => setOpen((p) => !p)} className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/5 transition-colors">
        <div>
          <p className="text-light font-medium text-sm">{update.month}</p>
          <p className="text-muted text-xs mt-0.5">Submitted {update.submitted}</p>
        </div>
        {open ? <ChevronUp size={16} className="text-muted" /> : <ChevronDown size={16} className="text-muted" />}
      </button>
      {open && (
        <div className="px-5 pb-4 border-t border-border">
          <p className="text-muted text-sm leading-relaxed pt-3">{update.summary}</p>
        </div>
      )}
    </div>
  );
}

export function ResearchGroupSpace() {
  const { user } = useAuth();
  const addToast = useToast();
  const canInvite = usePermission("member:invite");
  const canRemove = usePermission("member:remove");

  const [tab, setTab] = useState("overview");
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const group = researchGroups.find((g) => g.id === user?.researchGroupId);
  const groupMembers = members.filter((m) => m.researchGroupId === user?.researchGroupId);
  const groupResources = portalResources.filter((r) => r.researchGroupId === user?.researchGroupId);

  if (!group) return <div className="text-center py-20 text-muted">No research group assigned to your account.</div>;

  const tabs = ["overview", "projects", "members", "updates", "resources"];
  const statusVariant = { Active: "teal", Paused: "amber", Completed: "gray" };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Group header */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Badge variant="teal">{group.shortName}</Badge>
              <Badge variant="green">Active</Badge>
            </div>
            <h2 className="text-2xl font-heading font-bold text-light">{group.name}</h2>
            <p className="text-muted text-sm mt-1">Supervised by {group.supervisor}</p>
          </div>
          <div className="text-right text-sm text-muted">
            <p>{group.memberCount} members</p>
            <p>Formed {group.formed}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all
              ${tab === t
                ? "bg-accent/10 text-accent border border-accent/40"
                : "text-muted hover:text-light"
              }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="bg-surface border border-border rounded-xl p-6">
            <h3 className="font-heading font-semibold text-light mb-3">About this Group</h3>
            <p className="text-muted text-sm leading-relaxed">{group.description}</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { label: "Group Lead", value: group.lead.name, sub: `Batch ${group.lead.batch}` },
              { label: "Supervisor", value: group.supervisor, sub: "Faculty" },
              { label: "Domain", value: group.domain, sub: `Formed ${group.formed}` },
            ].map(({ label, value, sub }) => (
              <div key={label} className="bg-surface border border-border rounded-xl p-4">
                <p className="text-muted text-xs mb-1">{label}</p>
                <p className="text-light font-semibold text-sm">{value}</p>
                <p className="text-muted text-xs mt-0.5">{sub}</p>
              </div>
            ))}
          </div>
          <div className="bg-surface border border-border rounded-xl p-6">
            <h3 className="font-heading font-semibold text-light mb-3">Research Keywords</h3>
            <div className="flex flex-wrap gap-2">
              {group.tags.map((tag) => (
                <span key={tag} className="bg-accent/10 text-accent text-xs px-3 py-1.5 rounded-full border border-accent/20">{tag}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "projects" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => addToast("Add project feature coming soon!", "info")}
              className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors"
            >
              <Plus size={14} /> Add Project
            </button>
          </div>
          {placeholderProjects.map((proj) => (
            <div key={proj.id} className="bg-surface border border-border rounded-xl p-5 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-light font-semibold text-sm">{proj.name}</h3>
                  <Badge variant={statusVariant[proj.status] || "gray"}>{proj.status}</Badge>
                </div>
                <p className="text-muted text-sm">{proj.desc}</p>
                <p className="text-muted text-xs mt-2">{proj.members} member{proj.members !== 1 ? "s" : ""} assigned</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "members" && (
        <div className="space-y-4">
          {canInvite && (
            <div className="flex justify-end">
              <button
                onClick={() => setInviteOpen(true)}
                className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors shadow-teal-glow"
              >
                <UserPlus size={14} /> Invite Member
              </button>
            </div>
          )}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupMembers.map((m) => {
              const profileId = m.user_id || m.id;
              return (
              <div key={m.id} className="bg-surface border border-border rounded-xl p-5 flex items-center gap-4">
                <Link to={`/members/students/${profileId}`} className="flex-shrink-0">
                  <Avatar name={m.name} size="md" role={m.role} />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/members/students/${profileId}`}
                    className="text-light font-medium text-sm hover:text-accent transition-colors truncate block">
                    {m.name}
                  </Link>
                  <p className="text-muted text-xs">Batch {m.batch}</p>
                  <Badge variant={m.role === "Research Group Lead" ? "teal" : "gray"} className="mt-1.5">
                    {m.role === "Research Group Lead" ? "Lead" : "Member"}
                  </Badge>
                </div>
                {canRemove && m.role !== "Research Group Lead" && (
                  <button
                    onClick={() => addToast("Remove member: confirm in modal (coming soon)", "info")}
                    className="text-muted hover:text-red-400 transition-colors flex-shrink-0"
                    title="Remove member"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            );})}
          </div>
        </div>
      )}

      {tab === "updates" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setUpdateModalOpen(true)}
              className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors"
            >
              <Plus size={14} /> Submit Update
            </button>
          </div>
          {pastUpdates.map((u) => <UpdateAccordion key={u.id} update={u} />)}
        </div>
      )}

      {tab === "resources" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => addToast("Upload resource feature coming soon!", "info")}
              className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors"
            >
              <Upload size={14} /> Upload to Group
            </button>
          </div>
          {groupResources.length === 0 ? (
            <div className="text-center py-12 bg-surface border border-dashed border-border rounded-xl">
              <FileText size={32} className="text-muted mx-auto mb-3" />
              <p className="text-light font-semibold">No group resources yet</p>
            </div>
          ) : (
            groupResources.map((r) => (
              <div key={r.id} className="bg-surface border border-border rounded-xl p-5">
                <p className="text-light font-medium text-sm">{r.title}</p>
                <p className="text-muted text-xs mt-1">{r.date} · {r.size}</p>
              </div>
            ))
          )}
        </div>
      )}

      <UpdateModal isOpen={updateModalOpen} onClose={() => setUpdateModalOpen(false)} />
      <InviteModal isOpen={inviteOpen} onClose={() => setInviteOpen(false)} groupId={group?.id} />
    </div>
  );
}

export default ResearchGroupSpace;
