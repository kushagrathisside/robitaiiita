import { useEffect, useState } from "react";
import { Bell, Pin, Plus, Edit2, Trash2 } from "lucide-react";
import { noticesApi } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { NoticeCard } from "../../components/portal/NoticeCard";
import { SkeletonCard } from "../../components/ui/Skeleton";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";

const CAN_CREATE = ["Management Committee", "Moderator", "CIR Head", "Admin"];
const CAN_DELETE_ANY = ["Moderator", "CIR Head", "Admin"];
const PAGE = 15;

export function NoticeBoard() {
  const { user } = useAuth();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", body: "", category: "General", pinned: false });
  const [submitting, setSubmitting] = useState(false);

  const canCreate = CAN_CREATE.includes(user?.role);

  const load = async (skip = 0, append = false) => {
    if (skip === 0) setLoading(true); else setLoadingMore(true);
    try {
      const res = await noticesApi.list({ limit: PAGE, skip });
      const data = res.data;
      setNotices((prev) => append ? [...prev, ...data] : data);
      setHasMore(data.length === PAGE);
    } catch {
      setError("Failed to load notices.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => { load(0, false); }, []);

  const handleMarkRead = async (id) => {
    await noticesApi.markRead(id);
    setNotices((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
  };

  const handleDelete = async (id) => {
    try {
      await noticesApi.delete(id);
      setNotices((prev) => prev.filter((n) => n.id !== id));
    } catch { /* ignore */ }
  };

  const canDeleteNotice = (n) =>
    CAN_DELETE_ANY.includes(user?.role) || n.posted_by_id === user?.id;

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await noticesApi.create(form);
      setNotices((prev) => [res.data, ...prev]);
      setShowCreate(false);
      setForm({ title: "", body: "", category: "General", pinned: false });
    } catch {
      // TODO: show error toast
    } finally {
      setSubmitting(false);
    }
  };

  const pinned = notices.filter((n) => n.pinned);
  const regular = notices.filter((n) => !n.pinned);
  const unread = notices.filter((n) => !n.is_read).length;

  if (loading) {
    return (
      <div className="space-y-3 max-w-4xl mx-auto">
        {Array(3).fill(0).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  if (error) {
    return <p className="text-red-400 text-sm">{error}</p>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-accent/10 border border-accent/30 rounded-xl px-4 py-2">
            <Bell size={15} className="text-accent" />
            <span className="text-accent text-sm font-semibold">{unread} unread</span>
          </div>
          <p className="text-muted text-sm">{notices.length} total notices</p>
        </div>
        {canCreate && (
          <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
            <Plus size={14} /> Post Notice
          </Button>
        )}
      </div>

      {/* Pinned */}
      {pinned.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Pin size={13} className="text-accent" />
            <p className="text-muted text-xs font-medium uppercase tracking-wider">Pinned</p>
          </div>
          <div className="space-y-3">
            {pinned.map((n) => (
              <div key={n.id} className="relative group">
                <NoticeCard notice={n} onMarkRead={handleMarkRead} />
                {canDeleteNotice(n) && (
                  <button onClick={() => handleDelete(n.id)}
                    className="absolute top-3 right-3 text-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Regular */}
      <div>
        <p className="text-muted text-xs font-medium uppercase tracking-wider mb-3">All Notices</p>
        {regular.length === 0 ? (
          <div className="text-center py-12 bg-surface border border-border rounded-xl">
            <Bell size={32} className="text-muted mx-auto mb-3" />
            <p className="text-light font-semibold">No notices yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {regular.map((n) => (
              <div key={n.id} className="relative group">
                <NoticeCard notice={n} onMarkRead={handleMarkRead} />
                {canDeleteNotice(n) && (
                  <button onClick={() => handleDelete(n.id)}
                    className="absolute top-3 right-3 text-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
            {hasMore && (
              <button
                onClick={() => load(notices.length, true)}
                disabled={loadingMore}
                className="w-full py-3 text-accent text-sm font-medium border border-accent/20 rounded-xl hover:bg-accent/5 transition-colors disabled:opacity-60"
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Post Notice">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-muted text-xs block mb-1">Title</label>
            <input
              className="w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent"
              value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="text-muted text-xs block mb-1">Body</label>
            <textarea
              rows={4}
              className="w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent resize-none"
              value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              required
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-muted text-xs block mb-1">Category</label>
              <select
                className="w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent"
                value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {["General", "Deadline", "Event", "Meeting", "Opportunity", "Academic"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 mt-5">
              <input
                type="checkbox"
                id="pinned"
                checked={form.pinned}
                onChange={(e) => setForm((f) => ({ ...f, pinned: e.target.checked }))}
                className="accent-[#00C9A7]"
              />
              <label htmlFor="pinned" className="text-muted text-sm">Pin notice</label>
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" size="sm" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit" disabled={submitting}>
              {submitting ? "Posting…" : "Post Notice"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default NoticeBoard;
