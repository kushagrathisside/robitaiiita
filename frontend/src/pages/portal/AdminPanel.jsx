import { useState, useEffect } from "react";
import { Users, FileText, ShieldCheck, Plus, Edit2, Save, X } from "lucide-react";
import { adminApi, pageContentApi } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { SkeletonCard } from "../../components/ui/Skeleton";

const ROLES = ["Student", "Alumni", "Faculty", "Research Group Lead", "Management Committee", "Lab Assistant", "Moderator", "CIR Head", "Admin"];

const roleBadge = { Admin: "red", "CIR Head": "blue", Moderator: "amber", "Research Group Lead": "teal", Student: "gray", Alumni: "gray", Faculty: "blue" };

const TABS = [
  { id: "users", label: "User Management", icon: Users },
  { id: "content", label: "Page Content", icon: FileText },
];

// ── User Management ──────────────────────────────────────────────────────────

function UserRow({ user, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ role: user.role, is_active: user.is_active, position_title: user.position_title || "" });
  const addToast = useToast();

  const save = async () => {
    try {
      const payload = { ...form, position_title: form.position_title || null };
      await onUpdate(user.id, payload);
      setEditing(false);
    } catch { addToast("Update failed", "error"); }
  };

  return (
    <div className="bg-primary border border-border rounded-xl p-4 flex items-start gap-4 flex-wrap">
      <div className="flex-1 min-w-0">
        <p className="text-light font-medium text-sm">{user.name}</p>
        <p className="text-muted text-xs">{user.email}</p>
        {user.batch && <p className="text-muted text-xs">Batch {user.batch}</p>}
        {!editing && user.position_title && (
          <p className="text-accent text-xs mt-0.5">{user.position_title}</p>
        )}
      </div>
      {editing ? (
        <div className="flex flex-col gap-2 min-w-[260px]">
          <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            className="bg-surface border border-border rounded-lg px-2 py-1.5 text-light text-xs focus:outline-none focus:border-accent">
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <input
            type="text"
            placeholder="Position title (e.g. President, Events Lead)"
            value={form.position_title}
            onChange={(e) => setForm((f) => ({ ...f, position_title: e.target.value }))}
            className="bg-surface border border-border rounded-lg px-2 py-1.5 text-light text-xs focus:outline-none focus:border-accent placeholder:text-muted/50"
          />
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-muted text-xs cursor-pointer">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} className="accent-[#00C9A7]" />
              Active
            </label>
            <button onClick={save} className="text-accent text-xs border border-accent/30 px-2 py-1.5 rounded-lg hover:bg-accent/10"><Save size={12} /></button>
            <button onClick={() => setEditing(false)} className="text-muted text-xs border border-border px-2 py-1.5 rounded-lg hover:text-light"><X size={12} /></button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Badge variant={roleBadge[user.role] || "gray"}>{user.role}</Badge>
          {!user.is_active && <Badge variant="red">Inactive</Badge>}
          <button onClick={() => setEditing(true)} className="text-muted hover:text-accent transition-colors">
            <Edit2 size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function UsersTab() {
  const addToast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "Student", batch: "", program: "", position_title: "" });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    adminApi.listUsers({ limit: 200 })
      .then((r) => setUsers(r.data))
      .catch(() => addToast("Failed to load users", "error"))
      .finally(() => setLoading(false));
  }, []);

  const handleUpdate = async (userId, data) => {
    const res = await adminApi.updateUser(userId, data);
    setUsers((prev) => prev.map((u) => u.id === userId ? res.data : u));
    addToast("User updated", "success");
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await adminApi.createUser(form);
      setUsers((prev) => [res.data, ...prev]);
      setShowCreate(false);
      setForm({ name: "", email: "", password: "", role: "Student", batch: "", program: "", position_title: "" });
      addToast("User created", "success");
    } catch (err) {
      addToast(err.response?.data?.detail || "Failed to create user", "error");
    } finally {
      setCreating(false);
    }
  };

  const inp = "w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent";

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
          <Plus size={14} /> Create User
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">{Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : users.map((u) => (
        <UserRow key={u.id} user={u} onUpdate={handleUpdate} />
      ))}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create User">
        <form onSubmit={handleCreate} className="space-y-3">
          {[
            { key: "name", label: "Name", type: "text" },
            { key: "email", label: "Email", type: "email" },
            { key: "password", label: "Password", type: "password" },
            { key: "batch", label: "Batch (optional)", type: "text" },
            { key: "program", label: "Program (optional)", type: "text" },
            { key: "position_title", label: "Position title (optional)", type: "text", placeholder: "e.g. President, Events Lead, Professor" },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label className="text-muted text-xs block mb-1">{label}</label>
              <input type={type} value={form[key]} placeholder={placeholder}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                required={!label.includes("optional")} className={inp} />
            </div>
          ))}
          <div>
            <label className="text-muted text-xs block mb-1">Role</label>
            <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} className={inp + " cursor-pointer"}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" size="sm" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit" disabled={creating}>{creating ? "Creating…" : "Create"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── Page Content Editor ──────────────────────────────────────────────────────

function ContentBlock({ block, onSaved }) {
  const addToast = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: block.title, body: block.body });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await pageContentApi.update(block.slug, form);
      onSaved(res.data);
      setEditing(false);
      addToast("Content saved", "success");
    } catch { addToast("Save failed", "error"); }
    finally { setSaving(false); }
  };

  return (
    <div className="bg-primary border border-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-light font-medium text-sm">{block.title}</p>
          <p className="text-muted text-xs mt-0.5 font-mono">{block.slug}</p>
        </div>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="text-muted hover:text-accent transition-colors">
            <Edit2 size={14} />
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={save} disabled={saving} className="text-accent text-xs border border-accent/30 px-3 py-1 rounded-lg hover:bg-accent/10 disabled:opacity-60">
              {saving ? "…" : "Save"}
            </button>
            <button onClick={() => setEditing(false)} className="text-muted text-xs border border-border px-3 py-1 rounded-lg hover:text-light">Cancel</button>
          </div>
        )}
      </div>
      {editing ? (
        <textarea
          value={form.body}
          onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          rows={4}
          className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent resize-y"
        />
      ) : (
        <p className="text-muted text-sm leading-relaxed line-clamp-3">{block.body || <em>No content</em>}</p>
      )}
      {block.updated_at && (
        <p className="text-muted text-xs mt-2">
          Last updated {new Date(block.updated_at).toLocaleDateString()}
        </p>
      )}
    </div>
  );
}

function ContentTab() {
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState("all");
  const addToast = useToast();

  const SECTIONS = ["all", "home", "research", "society", "academics"];

  useEffect(() => {
    pageContentApi.list(section === "all" ? undefined : section)
      .then((r) => setBlocks(r.data))
      .catch(() => addToast("Failed to load content", "error"))
      .finally(() => setLoading(false));
  }, [section]);

  const handleSaved = (updated) => {
    setBlocks((prev) => prev.map((b) => b.slug === updated.slug ? updated : b));
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {SECTIONS.map((s) => (
          <button key={s} onClick={() => setSection(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all capitalize
              ${section === s ? "bg-accent/10 border-accent/40 text-accent" : "border-border text-muted hover:text-light"}`}>
            {s}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : blocks.map((b) => (
        <ContentBlock key={b.slug} block={b} onSaved={handleSaved} />
      ))}
    </div>
  );
}

// ── Main AdminPanel ──────────────────────────────────────────────────────────

export function AdminPanel() {
  const { user } = useAuth();
  const [tab, setTab] = useState("users");

  const isCirHead = user?.role === "CIR Head";

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck size={20} className="text-accent" />
        <h2 className="text-xl font-heading font-bold text-light">
          {isCirHead ? "CIR Head Panel" : "Admin Panel"}
        </h2>
        <Badge variant={isCirHead ? "blue" : "red"}>{user?.role}</Badge>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface border border-border rounded-xl p-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all
              ${tab === t.id ? "bg-accent/10 text-accent" : "text-muted hover:text-light"}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "users" && <UsersTab />}
      {tab === "content" && <ContentTab />}
    </div>
  );
}

export default AdminPanel;
