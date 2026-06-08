import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, ChevronDown, ChevronUp, FileText, UserPlus, Trash2, Edit2, Download } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { membersApi, researchGroupsApi, projectsApi, groupUpdatesApi, resourcesApi, avatarUrl, downloadResource } from "../../lib/api";
import Badge from "../../components/ui/Badge";
import Avatar from "../../components/ui/Avatar";
import Modal from "../../components/ui/Modal";
import Button from "../../components/ui/Button";
import { useToast } from "../../components/ui/Toast";
import { SkeletonCard } from "../../components/ui/Skeleton";

const CAN_INVITE = ["Research Group Lead", "CIR Head", "Moderator", "Admin"];
const CAN_REMOVE = ["Research Group Lead", "CIR Head", "Admin"];
const CAN_MANAGE = ["Research Group Lead", "CIR Head", "Moderator", "Admin"];

const statusVariant = { active: "teal", paused: "amber", completed: "gray" };

function UpdateAccordion({ update }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-primary border border-border rounded-xl overflow-hidden">
      <button onClick={() => setOpen((p) => !p)} className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/5 transition-colors">
        <div>
          <p className="text-light font-medium text-sm">{update.month}</p>
          <p className="text-muted text-xs mt-0.5">Submitted {new Date(update.created_at).toLocaleDateString()}</p>
        </div>
        {open ? <ChevronUp size={16} className="text-muted" /> : <ChevronDown size={16} className="text-muted" />}
      </button>
      {open && (
        <div className="px-5 pb-4 border-t border-border space-y-3 pt-3">
          <p className="text-muted text-sm leading-relaxed">{update.summary}</p>
          {update.projects_text && <div><p className="text-muted text-xs font-medium uppercase tracking-wider mb-1">Projects</p><p className="text-muted text-sm">{update.projects_text}</p></div>}
          {update.developments && <div><p className="text-muted text-xs font-medium uppercase tracking-wider mb-1">Developments</p><p className="text-muted text-sm">{update.developments}</p></div>}
          {update.goals && <div><p className="text-muted text-xs font-medium uppercase tracking-wider mb-1">Next Month Goals</p><p className="text-muted text-sm">{update.goals}</p></div>}
        </div>
      )}
    </div>
  );
}

export function ResearchGroupSpace() {
  const { user } = useAuth();
  const addToast = useToast();

  const [tab, setTab] = useState("overview");
  const [group, setGroup] = useState(null);
  const [groupMembers, setGroupMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  // Invite modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  // Update modal
  const [updateOpen, setUpdateOpen] = useState(false);
  const [updateForm, setUpdateForm] = useState({ month: "", summary: "", projects_text: "", developments: "", goals: "" });
  const [submittingUpdate, setSubmittingUpdate] = useState(false);

  // Create project modal
  const [projectOpen, setProjectOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ name: "", description: "", status: "active" });
  const [submittingProject, setSubmittingProject] = useState(false);

  // Edit project modal
  const [editProject, setEditProject] = useState(null);
  const [editProjectForm, setEditProjectForm] = useState({ name: "", description: "", status: "active" });
  const [editingProject, setEditingProject] = useState(false);

  const groupId = user?.research_group_id;

  useEffect(() => {
    if (!groupId) { queueMicrotask(() => setLoading(false)); return; }
    (async () => {
      try {
        const [grp, mems, projs, upds, res] = await Promise.all([
          researchGroupsApi.get(groupId),
          membersApi.list({ research_group_id: groupId, limit: 100 }),
          projectsApi.list(groupId),
          groupUpdatesApi.list(groupId),
          resourcesApi.list({ research_group_id: groupId }),
        ]);
        setGroup(grp.data);
        setGroupMembers(mems.data);
        setProjects(projs.data);
        setUpdates(upds.data);
        setResources(res.data);
      } catch { addToast("Failed to load group data", "error"); }
      finally { setLoading(false); }
    })();
  }, [groupId]);

  const handleInvite = async (e) => {
    e.preventDefault();
    setInviting(true);
    try {
      const res = await membersApi.invite({ email: inviteEmail, research_group_id: groupId });
      setGroupMembers((prev) => [...prev, res.data]);
      setGroup((g) => g ? { ...g, member_count: (g.member_count || 0) + 1 } : g);
      addToast(`${inviteEmail} added to your research group.`, "success");
      setInviteEmail(""); setInviteOpen(false);
    } catch (err) { addToast(err.response?.data?.detail || "Could not add member.", "error"); }
    finally { setInviting(false); }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await membersApi.remove(memberId);
      setGroupMembers((prev) => prev.filter((m) => m.id !== memberId));
      setGroup((g) => g ? { ...g, member_count: Math.max(0, (g.member_count || 1) - 1) } : g);
      addToast("Member removed.", "success");
    } catch (err) { addToast(err.response?.data?.detail || "Failed to remove member.", "error"); }
  };

  const handleSubmitUpdate = async (e) => {
    e.preventDefault();
    setSubmittingUpdate(true);
    try {
      const res = await groupUpdatesApi.create({ ...updateForm, research_group_id: groupId });
      setUpdates((prev) => [res.data, ...prev]);
      addToast("Monthly update submitted!", "success");
      setUpdateForm({ month: "", summary: "", projects_text: "", developments: "", goals: "" });
      setUpdateOpen(false);
    } catch (err) { addToast(err.response?.data?.detail || "Failed to submit update.", "error"); }
    finally { setSubmittingUpdate(false); }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setSubmittingProject(true);
    try {
      const res = await projectsApi.create({ ...projectForm, research_group_id: groupId });
      setProjects((prev) => [res.data, ...prev]);
      addToast("Project created!", "success");
      setProjectForm({ name: "", description: "", status: "active" }); setProjectOpen(false);
    } catch (err) { addToast(err.response?.data?.detail || "Failed to create project.", "error"); }
    finally { setSubmittingProject(false); }
  };

  const openEditProject = (proj) => {
    setEditProject(proj);
    setEditProjectForm({ name: proj.name, description: proj.description || "", status: proj.status });
  };

  const handleEditProject = async (e) => {
    e.preventDefault();
    setEditingProject(true);
    try {
      const res = await projectsApi.update(editProject.id, editProjectForm);
      setProjects((prev) => prev.map((p) => p.id === editProject.id ? res.data : p));
      addToast("Project updated.", "success");
      setEditProject(null);
    } catch (err) { addToast(err.response?.data?.detail || "Failed to update project.", "error"); }
    finally { setEditingProject(false); }
  };

  const handleDeleteProject = async (projectId) => {
    try {
      await projectsApi.delete(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      addToast("Project deleted.", "success");
    } catch { addToast("Failed to delete project.", "error"); }
  };

  const handleDownload = async (resource) => {
    try {
      await downloadResource(resource.id, resource.title);
    } catch { addToast("Download failed.", "error"); }
  };

  const canInvite = CAN_INVITE.includes(user?.role);
  const canRemove = CAN_REMOVE.includes(user?.role);
  const canManage = CAN_MANAGE.includes(user?.role);

  const inp = "w-full bg-primary border border-border rounded-lg px-3 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";

  if (loading) {
    return <div className="space-y-4"><SkeletonCard /><SkeletonCard /></div>;
  }

  // Management Committee members have no research group — show a helpful message
  if (!groupId || !group) {
    const isMC = user?.role === "Management Committee";
    return (
      <div className="text-center py-20 max-w-lg mx-auto space-y-4">
        <p className="text-light font-semibold text-lg">
          {isMC ? "Management Committee members don't belong to research groups." : "No research group assigned to your account."}
        </p>
        <p className="text-muted text-sm leading-relaxed">
          {isMC
            ? "Your work is in the operational domain — use the Notice Board to post announcements or the Resource Hub to share materials."
            : "Contact the Admin or CIR Head to be added to a research group."}
        </p>
        {isMC && (
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/portal/notices" className="text-accent text-sm border border-accent/30 px-4 py-2 rounded-lg hover:bg-accent/10 transition-colors">
              Notice Board
            </Link>
            <Link to="/portal/resources" className="text-accent text-sm border border-accent/30 px-4 py-2 rounded-lg hover:bg-accent/10 transition-colors">
              Resource Hub
            </Link>
          </div>
        )}
      </div>
    );
  }

  const TABS = ["overview", "projects", "members", "updates", "resources"];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Group header */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Badge variant="teal">{group.short_name}</Badge>
              <Badge variant="green">{group.status}</Badge>
            </div>
            <h2 className="text-2xl font-heading font-bold text-light">{group.name}</h2>
            <p className="text-muted text-sm mt-1">Supervised by {group.supervisor}</p>
          </div>
          <div className="text-right text-sm text-muted">
            <p>{group.member_count} members</p>
            <p>Formed {group.formed}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all
              ${tab === t ? "bg-accent/10 text-accent border border-accent/40" : "text-muted hover:text-light"}`}>
            {t}
          </button>
        ))}
      </div>

      {/* ── Overview ── */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="bg-surface border border-border rounded-xl p-6">
            <h3 className="font-heading font-semibold text-light mb-3">About this Group</h3>
            <p className="text-muted text-sm leading-relaxed">{group.description}</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { label: "Group Lead", value: group.lead_name || "—", sub: group.lead_batch ? `Batch ${group.lead_batch}` : "" },
              { label: "Supervisor", value: group.supervisor, sub: "Faculty" },
              { label: "Domain", value: group.domain, sub: `Formed ${group.formed}` },
            ].map(({ label, value, sub }) => (
              <div key={label} className="bg-surface border border-border rounded-xl p-4">
                <p className="text-muted text-xs mb-1">{label}</p>
                <p className="text-light font-semibold text-sm">{value}</p>
                {sub && <p className="text-muted text-xs mt-0.5">{sub}</p>}
              </div>
            ))}
          </div>
          {group.tags?.length > 0 && (
            <div className="bg-surface border border-border rounded-xl p-6">
              <h3 className="font-heading font-semibold text-light mb-3">Research Keywords</h3>
              <div className="flex flex-wrap gap-2">
                {group.tags.map((tag) => (
                  <span key={tag} className="bg-accent/10 text-accent text-xs px-3 py-1.5 rounded-full border border-accent/20">{tag}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Projects ── */}
      {tab === "projects" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setProjectOpen(true)}>
                <Plus size={14} /> Add Project
              </Button>
            </div>
          )}
          {projects.length === 0 ? (
            <div className="text-center py-12 bg-surface border border-dashed border-border rounded-xl">
              <p className="text-muted">No projects yet.</p>
            </div>
          ) : projects.map((proj) => (
            <div key={proj.id} className="bg-surface border border-border rounded-xl p-5 flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-light font-semibold text-sm">{proj.name}</h3>
                  <Badge variant={statusVariant[proj.status] || "gray"}>{proj.status}</Badge>
                </div>
                {proj.description && <p className="text-muted text-sm">{proj.description}</p>}
              </div>
              {canManage && (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button onClick={() => openEditProject(proj)}
                    className="text-muted hover:text-accent transition-colors p-1 rounded">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => handleDeleteProject(proj.id)}
                    className="text-muted hover:text-red-400 transition-colors p-1 rounded">
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Members ── */}
      {tab === "members" && (
        <div className="space-y-4">
          {canInvite && (
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setInviteOpen(true)}>
                <UserPlus size={14} /> Invite Member
              </Button>
            </div>
          )}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupMembers.map((m) => (
              <div key={m.id} className="bg-surface border border-border rounded-xl p-5 flex items-center gap-4">
                <Link to={`/members/students/${m.user_id}`} className="flex-shrink-0">
                  <Avatar name={m.name} image={avatarUrl(m.avatar_path)} size="md" role={m.system_role} />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/members/students/${m.user_id}`}
                    className="text-light font-medium text-sm hover:text-accent transition-colors truncate block">
                    {m.name}
                  </Link>
                  {m.batch && <p className="text-muted text-xs">Batch {m.batch}</p>}
                  <Badge variant={m.role_in_group === "lead" ? "teal" : "gray"} className="mt-1.5">
                    {m.role_in_group === "lead" ? "Lead" : "Member"}
                  </Badge>
                </div>
                {canRemove && m.role_in_group !== "lead" && (
                  <button onClick={() => handleRemoveMember(m.id)}
                    className="text-muted hover:text-red-400 transition-colors flex-shrink-0">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Updates ── */}
      {tab === "updates" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setUpdateOpen(true)}>
                <Plus size={14} /> Submit Update
              </Button>
            </div>
          )}
          {updates.length === 0 ? (
            <div className="text-center py-12 bg-surface border border-dashed border-border rounded-xl">
              <p className="text-muted">No monthly updates submitted yet.</p>
            </div>
          ) : updates.map((u) => <UpdateAccordion key={u.id} update={u} />)}
        </div>
      )}

      {/* ── Resources ── */}
      {tab === "resources" && (
        <div className="space-y-3">
          {resources.length === 0 ? (
            <div className="text-center py-12 bg-surface border border-dashed border-border rounded-xl">
              <FileText size={32} className="text-muted mx-auto mb-3" />
              <p className="text-light font-semibold">No group resources yet</p>
            </div>
          ) : resources.map((r) => (
            <div key={r.id} className="bg-surface border border-border rounded-xl p-5 flex items-start gap-4">
              <div className="w-9 h-9 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <FileText size={16} className="text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-light font-medium text-sm">{r.title}</p>
                <p className="text-muted text-xs mt-1">{new Date(r.created_at).toLocaleDateString()} · {r.uploaded_by_name}</p>
              </div>
              <button
                onClick={() => handleDownload(r)}
                className="flex items-center gap-1.5 text-accent text-xs font-medium hover:underline flex-shrink-0"
              >
                <Download size={13} /> Download
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Invite modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Member to Group">
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-muted text-xs mb-1.5">Member Email (must have a Robita account)</label>
            <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="member@iiita.ac.in" className={inp} />
          </div>
          <p className="text-muted text-xs">Contact Admin if the user doesn't have an account yet.</p>
          <Button variant="primary" size="md" type="submit" disabled={inviting} className="w-full">
            {inviting ? "Adding…" : "Add to Group"}
          </Button>
        </form>
      </Modal>

      {/* Submit update modal */}
      <Modal open={updateOpen} onClose={() => setUpdateOpen(false)} title="Submit Monthly Update">
        <form onSubmit={handleSubmitUpdate} className="space-y-4">
          <div>
            <label className="block text-muted text-xs mb-1.5">Month (YYYY-MM) *</label>
            <input required value={updateForm.month} onChange={(e) => setUpdateForm((f) => ({ ...f, month: e.target.value }))}
              placeholder="2025-02" className={inp} pattern="\d{4}-(?:0[1-9]|1[0-2])" />
          </div>
          {[
            { key: "summary", label: "Summary *", rows: 3, placeholder: "What did your group accomplish?" },
            { key: "projects_text", label: "Projects Update", rows: 2, placeholder: "Status of active projects..." },
            { key: "developments", label: "Notable Developments", rows: 2, placeholder: "Key findings, publications..." },
            { key: "goals", label: "Next Month Goals", rows: 2, placeholder: "What will your group focus on?" },
          ].map(({ key, label, rows, placeholder }) => (
            <div key={key}>
              <label className="block text-muted text-xs mb-1.5">{label}</label>
              <textarea required={key === "summary"} value={updateForm[key]}
                onChange={(e) => setUpdateForm((f) => ({ ...f, [key]: e.target.value }))}
                rows={rows} placeholder={placeholder} className={inp + " resize-none"} />
            </div>
          ))}
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" size="sm" type="button" onClick={() => setUpdateOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit" disabled={submittingUpdate}>
              {submittingUpdate ? "Submitting…" : "Submit Update"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create project modal */}
      <Modal open={projectOpen} onClose={() => setProjectOpen(false)} title="Create Project">
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-muted text-xs mb-1.5">Project Name *</label>
            <input required value={projectForm.name} onChange={(e) => setProjectForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Project name" className={inp} />
          </div>
          <div>
            <label className="block text-muted text-xs mb-1.5">Description</label>
            <textarea value={projectForm.description} onChange={(e) => setProjectForm((f) => ({ ...f, description: e.target.value }))}
              rows={3} className={inp + " resize-none"} />
          </div>
          <div>
            <label className="block text-muted text-xs mb-1.5">Status</label>
            <select value={projectForm.status} onChange={(e) => setProjectForm((f) => ({ ...f, status: e.target.value }))} className={inp + " cursor-pointer"}>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" size="sm" type="button" onClick={() => setProjectOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit" disabled={submittingProject}>
              {submittingProject ? "Creating…" : "Create Project"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit project modal */}
      {editProject && (
        <Modal open onClose={() => setEditProject(null)} title="Edit Project">
          <form onSubmit={handleEditProject} className="space-y-4">
            <div>
              <label className="block text-muted text-xs mb-1.5">Project Name *</label>
              <input required value={editProjectForm.name} onChange={(e) => setEditProjectForm((f) => ({ ...f, name: e.target.value }))}
                className={inp} />
            </div>
            <div>
              <label className="block text-muted text-xs mb-1.5">Description</label>
              <textarea value={editProjectForm.description} onChange={(e) => setEditProjectForm((f) => ({ ...f, description: e.target.value }))}
                rows={3} className={inp + " resize-none"} />
            </div>
            <div>
              <label className="block text-muted text-xs mb-1.5">Status</label>
              <select value={editProjectForm.status} onChange={(e) => setEditProjectForm((f) => ({ ...f, status: e.target.value }))} className={inp + " cursor-pointer"}>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" size="sm" type="button" onClick={() => setEditProject(null)}>Cancel</Button>
              <Button variant="primary" size="sm" type="submit" disabled={editingProject}>
                {editingProject ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default ResearchGroupSpace;
