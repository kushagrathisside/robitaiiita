import { useState, useEffect, useCallback } from "react";
import { FileArchive, Plus, Download, Trash2, Upload, FileText } from "lucide-react";
import { documentApi } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/Toast";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import { SkeletonCard } from "../../components/ui/Skeleton";

const DOC_TYPES = ["Constitution", "Policy", "SOP", "Minutes", "MOU", "Report", "Other"];
const PAGE = 20;

const UPLOAD_ROLES = ["Lab Assistant", "Management Committee", "Moderator", "CIR Head", "Admin"];
const DELETE_ROLES = ["Lab Assistant", "Moderator", "CIR Head", "Admin"];

const typeVariant = {
  Constitution: "teal", Policy: "blue", SOP: "amber",
  Minutes: "gray", MOU: "blue", Report: "amber", Other: "gray",
};

const inp = "w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent transition-colors";

function fmtSize(bytes) {
  if (!bytes) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentCard({ doc, canDelete, onDownload, onDelete, userId }) {
  const isOwner = doc.created_by_id === userId;
  const showDelete = canDelete || isOwner;

  return (
    <div className="bg-surface border border-border rounded-xl p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
            <FileText size={16} className="text-accent" />
          </div>
          <div>
            <p className="text-light text-sm font-semibold">{doc.title}</p>
            <p className="text-muted text-xs">{doc.created_by_name}</p>
          </div>
        </div>
        <Badge variant={typeVariant[doc.doc_type] || "gray"}>{doc.doc_type}</Badge>
      </div>

      {doc.description && <p className="text-muted text-xs mb-3 leading-relaxed">{doc.description}</p>}

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-3">
        {doc.version && (
          <span className="text-muted"><span className="text-light/50">Version: </span>{doc.version}</span>
        )}
        {doc.responsible_person && (
          <span className="text-muted col-span-2"><span className="text-light/50">Responsible: </span>{doc.responsible_person}</span>
        )}
        {doc.file_type && (
          <span className="text-muted uppercase">{doc.file_type}
            {doc.file_size_bytes ? <span className="text-light/40"> · {fmtSize(doc.file_size_bytes)}</span> : null}
          </span>
        )}
        <span className="text-muted">{new Date(doc.created_at).toLocaleDateString()}</span>
      </div>

      <div className="flex gap-2 pt-3 border-t border-border">
        {doc.file_path ? (
          <button onClick={() => onDownload(doc)}
            className="flex items-center gap-1.5 text-xs text-muted hover:text-accent transition-colors">
            <Download size={12} /> Download
          </button>
        ) : (
          <span className="text-xs text-muted/50 italic">No file attached</span>
        )}
        {showDelete && (
          <button onClick={() => onDelete(doc)}
            className="flex items-center gap-1.5 text-xs text-muted hover:text-red-400 transition-colors ml-auto">
            <Trash2 size={12} /> Delete
          </button>
        )}
      </div>
    </div>
  );
}

function UploadModal({ open, onClose, onUploaded }) {
  const addToast = useToast();
  const [form, setForm] = useState({
    title: "", doc_type: "Other", description: "",
    version: "", responsible_person: "",
  });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (f) => (e) => setForm((p) => ({ ...p, [f]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.title.trim()) { addToast("Title is required.", "error"); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      if (file) fd.append("file", file);
      const { data } = await documentApi.upload(fd);
      onUploaded(data);
      addToast("Document registered.", "success");
      onClose();
    } catch { addToast("Upload failed.", "error"); }
    finally { setSaving(false); }
  };

  useEffect(() => {
    if (!open) {
      queueMicrotask(() => {
        setForm({ title: "", doc_type: "Other", description: "", version: "", responsible_person: "" });
        setFile(null);
      });
    }
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title="Register Document" maxWidth="max-w-xl">
      <div className="space-y-3">
        <div>
          <label className="block text-muted text-xs mb-1">Title *</label>
          <input value={form.title} onChange={update("title")} placeholder="e.g. Lab Safety SOP v2" className={inp} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-muted text-xs mb-1">Document Type</label>
            <select value={form.doc_type} onChange={update("doc_type")}
              className="w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent">
              {DOC_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-muted text-xs mb-1">Version</label>
            <input value={form.version} onChange={update("version")} placeholder="e.g. 1.2" className={inp} />
          </div>
        </div>
        <div>
          <label className="block text-muted text-xs mb-1">Responsible Person</label>
          <input value={form.responsible_person} onChange={update("responsible_person")}
            placeholder="Name or role responsible for this document" className={inp} />
        </div>
        <div>
          <label className="block text-muted text-xs mb-1">Description</label>
          <textarea value={form.description} onChange={update("description")} rows={2}
            className={`${inp} resize-none`} />
        </div>
        <div>
          <label className="block text-muted text-xs mb-1">File <span className="text-muted/50">(optional)</span></label>
          <label className="flex items-center gap-2 cursor-pointer border border-dashed border-border rounded-lg p-3 hover:border-accent/50 transition-colors">
            <Upload size={14} className="text-muted" />
            <span className="text-muted text-xs">
              {file ? file.name : "Click to attach a file (PDF, DOCX, etc.)"}
            </span>
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files[0] || null)} />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button variant="primary" size="sm" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving…" : <><Upload size={13} /> Register</>}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function DocumentRegistry() {
  const { user } = useAuth();
  const addToast = useToast();
  const canUpload = UPLOAD_ROLES.includes(user?.role);
  const canDelete = DELETE_ROLES.includes(user?.role);

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback((skip = 0, append = false) => { (async () => {
    if (skip === 0) setLoading(true); else setLoadingMore(true);
    try {
      const params = { limit: PAGE, skip };
      if (filterType !== "all") params.doc_type = filterType;
      if (search) params.search = search;
      const { data } = await documentApi.list(params);
      setDocs((prev) => append ? [...prev, ...data] : data);
      setHasMore(data.length === PAGE);
    } catch { addToast("Failed to load documents", "error"); }
    finally { setLoading(false); setLoadingMore(false); }
  })(); }, [filterType, search]);

  useEffect(() => { load(0); }, [load]);

  const handleDownload = async (doc) => {
    try {
      await documentApi.download(doc.id, doc.title);
    } catch { addToast("Download failed.", "error"); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await documentApi.delete(deleteTarget.id);
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      addToast("Document deleted.", "success");
    } catch { addToast("Delete failed.", "error"); }
    finally { setDeleteTarget(null); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading font-bold text-light text-2xl">Document Registry</h1>
          <p className="text-muted text-sm mt-0.5">Institutional documents — SOPs, policies, meeting minutes, and more</p>
        </div>
        {canUpload && (
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus size={14} /> Register Document
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search documents…"
          className="bg-surface border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent w-56 transition-colors" />
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
          className="bg-surface border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent">
          <option value="all">All Types</option>
          {DOC_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      {/* Doc grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : docs.length === 0 ? (
        <div className="text-center py-16">
          <FileArchive size={40} className="text-muted mx-auto mb-3" />
          <p className="text-muted text-sm">No documents found.</p>
          {canUpload && <p className="text-muted text-xs mt-1">Click "Register Document" to add one.</p>}
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 gap-4">
            {docs.map((d) => (
              <DocumentCard key={d.id} doc={d} canDelete={canDelete}
                onDownload={handleDownload} onDelete={setDeleteTarget} userId={user?.id} />
            ))}
          </div>
          {hasMore && (
            <div className="text-center">
              <Button variant="outline" size="sm" onClick={() => load(docs.length, true)} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
        </>
      )}

      <UploadModal open={modalOpen} onClose={() => setModalOpen(false)}
        onUploaded={(d) => setDocs((prev) => [d, ...prev])} />

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Document" maxWidth="max-w-sm">
        <p className="text-muted text-sm mb-5">
          Delete <span className="text-light font-medium">{deleteTarget?.title}</span>? This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" size="sm" onClick={handleDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}

export default DocumentRegistry;
