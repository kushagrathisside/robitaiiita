import { useState, useEffect, useCallback } from "react";
import { Flame, Plus, Send, Trash2, ExternalLink, Tag, MessageCircle, X } from "lucide-react";
import { hotTopicsApi } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/Toast";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import Avatar from "../../components/ui/Avatar";
import { SkeletonCard } from "../../components/ui/Skeleton";

const REACTION_TYPES = [
  { key: "support", emoji: "👍", label: "Support" },
  { key: "collaborate", emoji: "🤝", label: "Collaborate" },
  { key: "interesting", emoji: "💡", label: "Interesting" },
];
const PAGE = 15;
const ELEVATED = ["Moderator", "CIR Head", "Admin"];
const inp = "w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent transition-colors";

function timeAgo(iso) {
  const d = (Date.now() - new Date(iso)) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  return `${Math.floor(d / 86400)}d ago`;
}

// ── Comment Modal ─────────────────────────────────────────────────────────────

function CommentModal({ open, onClose, topic, userId, userRole }) {
  const addToast = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const canModerate = ELEVATED.includes(userRole);

  useEffect(() => {
    if (!open || !topic) return;
    queueMicrotask(() => setLoading(true));
    hotTopicsApi.listComments(topic.id)
      .then(({ data }) => setComments(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open, topic]);

  const submit = async () => {
    if (!body.trim()) return;
    setPosting(true);
    try {
      const { data } = await hotTopicsApi.addComment(topic.id, body);
      setComments((prev) => [...prev, data]);
      setBody("");
    } catch { addToast("Failed to post comment.", "error"); }
    finally { setPosting(false); }
  };

  const deleteComment = async (cid) => {
    try {
      await hotTopicsApi.deleteComment(topic.id, cid);
      setComments((prev) => prev.filter((c) => c.id !== cid));
    } catch { addToast("Failed to delete.", "error"); }
  };

  return (
    <Modal open={open} onClose={onClose} title={topic?.title || "Comments"} maxWidth="max-w-xl">
      {topic && (
        <p className="text-muted text-sm leading-relaxed mb-4 border-b border-border pb-4">{topic.body}</p>
      )}
      <div className="space-y-3 max-h-64 overflow-y-auto pr-1 mb-4">
        {loading ? (
          <p className="text-muted text-xs text-center py-4">Loading…</p>
        ) : comments.length === 0 ? (
          <p className="text-muted text-xs text-center py-4">No comments yet. Be the first.</p>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2.5">
              <Avatar name={c.author_name} size="xs" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-light text-xs font-medium">{c.author_name}</span>
                  <span className="text-muted text-[10px]">{timeAgo(c.created_at)}</span>
                </div>
                <p className="text-muted text-xs leading-relaxed mt-0.5">{c.body}</p>
              </div>
              {(c.author_id === userId || canModerate) && (
                <button onClick={() => deleteComment(c.id)}
                  className="text-muted hover:text-red-400 transition-colors flex-shrink-0 mt-0.5">
                  <Trash2 size={11} />
                </button>
              )}
            </div>
          ))
        )}
      </div>
      <div className="flex gap-2 pt-3 border-t border-border">
        <input value={body} onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && submit()}
          placeholder="Write a comment…" className={`${inp} flex-1`} />
        <button onClick={submit} disabled={posting || !body.trim()}
          className="flex items-center justify-center w-9 h-9 bg-accent hover:bg-accent/80 rounded-lg disabled:opacity-40 transition-colors">
          <Send size={14} className="text-primary" />
        </button>
      </div>
    </Modal>
  );
}

// ── New / Edit Post Modal ─────────────────────────────────────────────────────

function PostModal({ open, onClose, onSave, initial }) {
  const addToast = useToast();
  const EMPTY = { title: "", body: "", tags: "", links: [{ label: "", url: "" }] };
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      if (initial) {
        setForm({
          title: initial.title,
          body: initial.body,
          tags: (initial.tags || []).join(", "),
          links: initial.links?.length ? initial.links : [{ label: "", url: "" }],
        });
      } else {
        setForm(EMPTY);
      }
    });
  }, [initial, open]);

  const addLink = () => setForm((p) => ({ ...p, links: [...p.links, { label: "", url: "" }] }));
  const removeLink = (i) => setForm((p) => ({ ...p, links: p.links.filter((_, idx) => idx !== i) }));
  const updateLink = (i, field, val) => setForm((p) => {
    const links = [...p.links];
    links[i] = { ...links[i], [field]: val };
    return { ...p, links };
  });

  const handleSave = async () => {
    if (!form.title.trim()) { addToast("Title is required.", "error"); return; }
    if (!form.body.trim()) { addToast("Body is required.", "error"); return; }
    setSaving(true);
    try {
      const tags = form.tags.split(",").map((t) => t.trim()).filter(Boolean);
      const links = form.links.filter((l) => l.url.trim());
      await onSave({ title: form.title, body: form.body, tags, links });
      onClose();
    } catch { addToast("Save failed.", "error"); }
    finally { setSaving(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit Post" : "New Post"} maxWidth="max-w-xl">
      <div className="space-y-3">
        <div>
          <label className="block text-muted text-xs mb-1">Title *</label>
          <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="What's the idea?" className={inp} />
        </div>
        <div>
          <label className="block text-muted text-xs mb-1">Body *</label>
          <textarea value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
            rows={4} className={`${inp} resize-none`}
            placeholder="Describe your idea, proposal, or discussion topic…" />
        </div>
        <div>
          <label className="block text-muted text-xs mb-1">Tags <span className="text-muted/50">(comma-separated)</span></label>
          <input value={form.tags} onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
            placeholder="e.g. ROS2, simulation, funding" className={inp} />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-muted text-xs">Links <span className="text-muted/50">(optional)</span></label>
            <button onClick={addLink} className="text-accent text-xs hover:underline">+ Add link</button>
          </div>
          <div className="space-y-2">
            {form.links.map((lnk, i) => (
              <div key={i} className="flex gap-2">
                <input value={lnk.label} onChange={(e) => updateLink(i, "label", e.target.value)}
                  placeholder="Label" className={`${inp} w-1/3`} />
                <input value={lnk.url} onChange={(e) => updateLink(i, "url", e.target.value)}
                  placeholder="https://…" className={`${inp} flex-1`} />
                {form.links.length > 1 && (
                  <button onClick={() => removeLink(i)} className="text-muted hover:text-red-400 transition-colors">
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Posting…" : initial ? "Save Changes" : "Post"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ── Post Card ─────────────────────────────────────────────────────────────────

function PostCard({ topic, onReact, onDelete, onEdit, onComment, userId, userRole }) {
  const canDelete = topic.author_id === userId || ELEVATED.includes(userRole);
  const canEdit = topic.author_id === userId;

  return (
    <div className="bg-surface border border-border rounded-xl p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <Avatar name={topic.author_name} size="sm" />
          <div>
            <p className="text-light text-sm font-semibold">{topic.author_name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-muted text-[11px]">{topic.author_role}</span>
              <span className="text-border">·</span>
              <span className="text-muted text-[11px]">{timeAgo(topic.created_at)}</span>
            </div>
          </div>
        </div>
        {(canEdit || canDelete) && (
          <div className="flex gap-3">
            {canEdit && (
              <button onClick={() => onEdit(topic)}
                className="text-muted hover:text-accent text-xs transition-colors">Edit</button>
            )}
            {canDelete && (
              <button onClick={() => onDelete(topic)}
                className="text-muted hover:text-red-400 transition-colors">
                <Trash2 size={13} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Title + body */}
      <h3 className="font-heading font-bold text-light text-base mb-2">{topic.title}</h3>
      <p className="text-muted text-sm leading-relaxed line-clamp-3 mb-3">{topic.body}</p>

      {/* Links */}
      {topic.links?.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {topic.links.map((l, i) => (
            <a key={i} href={l.url} target="_blank" rel="noreferrer"
              className="flex items-center gap-1 text-xs text-accent hover:underline">
              <ExternalLink size={11} /> {l.label || l.url}
            </a>
          ))}
        </div>
      )}

      {/* Tags */}
      {topic.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {topic.tags.map((t, i) => (
            <span key={i} className="flex items-center gap-1 text-[11px] text-muted border border-border rounded-full px-2 py-0.5">
              <Tag size={9} />{t}
            </span>
          ))}
        </div>
      )}

      {/* Reaction + comment bar */}
      <div className="flex items-center gap-3 pt-3 border-t border-border flex-wrap">
        {REACTION_TYPES.map(({ key, emoji, label }) => {
          const count = topic.reaction_counts?.[key] || 0;
          const active = topic.user_reaction === key;
          return (
            <button key={key} onClick={() => onReact(topic, key)}
              className={`flex items-center gap-1.5 text-xs rounded-full px-3 py-1.5 border transition-all
                ${active
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-muted hover:border-accent/40 hover:text-light"
                }`}>
              <span>{emoji}</span> {label} {count > 0 && <span className="font-semibold">{count}</span>}
            </button>
          );
        })}
        <button onClick={() => onComment(topic)}
          className="flex items-center gap-1.5 text-xs text-muted hover:text-accent transition-colors ml-auto">
          <MessageCircle size={13} /> {topic.comment_count || 0} comments
        </button>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export function HotTopics() {
  const { user } = useAuth();
  const addToast = useToast();

  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [tagFilter, setTagFilter] = useState("");

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [commentTarget, setCommentTarget] = useState(null);

  const load = useCallback((skip = 0, append = false) => { (async () => {
    if (skip === 0) setLoading(true); else setLoadingMore(true);
    try {
      const params = { limit: PAGE, skip };
      if (tagFilter) params.tag = tagFilter;
      const { data } = await hotTopicsApi.list(params);
      setTopics((prev) => append ? [...prev, ...data] : data);
      setHasMore(data.length === PAGE);
    } catch { addToast("Failed to load posts", "error"); }
    finally { setLoading(false); setLoadingMore(false); }
  })(); }, [tagFilter]);

  useEffect(() => { load(0); }, [load]);

  const handleCreate = async (form) => {
    const { data } = await hotTopicsApi.create(form);
    setTopics((prev) => [data, ...prev]);
    addToast("Post published.", "success");
  };

  const handleEdit = async (form) => {
    const { data } = await hotTopicsApi.update(editTarget.id, form);
    setTopics((prev) => prev.map((t) => t.id === data.id ? data : t));
    addToast("Post updated.", "success");
    setEditTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await hotTopicsApi.delete(deleteTarget.id);
      setTopics((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      addToast("Post deleted.", "success");
    } catch { addToast("Delete failed.", "error"); }
    finally { setDeleteTarget(null); }
  };

  const handleReact = async (topic, reactionKey) => {
    const isSame = topic.user_reaction === reactionKey;
    const newReaction = isSame ? null : reactionKey;
    // Optimistic update
    setTopics((prev) => prev.map((t) => {
      if (t.id !== topic.id) return t;
      const counts = { ...t.reaction_counts };
      if (t.user_reaction) counts[t.user_reaction] = Math.max(0, (counts[t.user_reaction] || 1) - 1);
      if (newReaction) counts[newReaction] = (counts[newReaction] || 0) + 1;
      return { ...t, user_reaction: newReaction, reaction_counts: counts };
    }));
    try {
      await hotTopicsApi.react(topic.id, newReaction);
    } catch {
      // Revert
      setTopics((prev) => prev.map((t) => t.id === topic.id ? topic : t));
      addToast("Reaction failed.", "error");
    }
  };

  // Update comment count after comment modal closes
  const handleCommentClose = () => {
    if (commentTarget) {
      hotTopicsApi.listComments(commentTarget.id)
        .then(({ data }) => {
          setTopics((prev) => prev.map((t) =>
            t.id === commentTarget.id ? { ...t, comment_count: data.length } : t
          ));
        })
        .catch(() => {});
    }
    setCommentTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading font-bold text-light text-2xl flex items-center gap-2">
            <Flame size={22} className="text-accent" /> Hot Topics
          </h1>
          <p className="text-muted text-sm mt-0.5">Ideas, proposals, and discussions from the community</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setPostModalOpen(true)}>
          <Plus size={14} /> New Post
        </Button>
      </div>

      {/* Tag filter */}
      <div className="flex items-center gap-3">
        <input value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}
          placeholder="Filter by tag…"
          className="bg-surface border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent w-48 transition-colors" />
        {tagFilter && (
          <button onClick={() => setTagFilter("")} className="text-muted hover:text-accent text-xs transition-colors">
            Clear
          </button>
        )}
      </div>

      {/* Feed */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : topics.length === 0 ? (
        <div className="text-center py-16">
          <Flame size={40} className="text-muted mx-auto mb-3" />
          <p className="text-muted text-sm">Nothing posted yet.</p>
          <p className="text-muted text-xs mt-1">Be the first — share an idea or start a discussion.</p>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {topics.map((t) => (
              <PostCard key={t.id} topic={t}
                onReact={handleReact}
                onDelete={setDeleteTarget}
                onEdit={(topic) => setEditTarget(topic)}
                onComment={setCommentTarget}
                userId={user?.id}
                userRole={user?.role} />
            ))}
          </div>
          {hasMore && (
            <div className="text-center">
              <Button variant="outline" size="sm" onClick={() => load(topics.length, true)} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
        </>
      )}

      {/* New post */}
      <PostModal open={postModalOpen} onClose={() => setPostModalOpen(false)} onSave={handleCreate} />

      {/* Edit post */}
      <PostModal open={!!editTarget} onClose={() => setEditTarget(null)}
        onSave={handleEdit} initial={editTarget} />

      {/* Delete confirm */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Post" maxWidth="max-w-sm">
        <p className="text-muted text-sm mb-5">
          Delete <span className="text-light font-medium">"{deleteTarget?.title}"</span>? This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" size="sm" onClick={handleDelete}>Delete</Button>
        </div>
      </Modal>

      {/* Comment modal */}
      <CommentModal open={!!commentTarget} onClose={handleCommentClose}
        topic={commentTarget} userId={user?.id} userRole={user?.role} />
    </div>
  );
}

export default HotTopics;
