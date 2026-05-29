import { useState, useEffect, useCallback } from "react";
import { Search, Upload, FileText, Download, Trash2, X, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { resourcesApi } from "../../lib/api";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import Button from "../../components/ui/Button";
import { useToast } from "../../components/ui/Toast";
import { SkeletonCard } from "../../components/ui/Skeleton";

const RESOURCE_TYPES = [
  { id: "all", label: "All Types" },
  { id: "Notes", label: "Notes" },
  { id: "Timetable", label: "Timetable" },
  { id: "Question Paper", label: "Question Paper" },
  { id: "PPT", label: "PPT" },
  { id: "Report", label: "Report" },
  { id: "Research Paper", label: "Research Paper" },
  { id: "Thesis", label: "Thesis" },
  { id: "Other", label: "Other" },
];

const typeVariant = {
  Notes: "teal", Timetable: "blue", "Question Paper": "amber",
  PPT: "blue", Report: "gray", "Research Paper": "teal", Thesis: "amber", Other: "gray",
};

const CAN_UPLOAD = ["Research Group Lead", "Management Committee", "Moderator", "CIR Head", "Admin", "Faculty"];

function fmt(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Upload progress panel (bottom-right) ────────────────────────────────────

function UploadTracker({ uploads, onCancel, onDismiss }) {
  if (uploads.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 w-80">
      {uploads.map((u) => (
        <div key={u.id}
          className="bg-surface border border-border rounded-xl shadow-2xl overflow-hidden animate-[fadeIn_0.2s_ease-out]">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2 min-w-0">
              {u.status === "uploading" && (
                <Loader2 size={14} className="text-accent animate-spin flex-shrink-0" />
              )}
              {u.status === "done" && (
                <CheckCircle size={14} className="text-accent flex-shrink-0" />
              )}
              {u.status === "error" && (
                <AlertCircle size={14} className="text-red-400 flex-shrink-0" />
              )}
              <p className="text-light text-xs font-medium truncate">{u.name}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0 ml-2">
              {u.status === "uploading" && (
                <button
                  onClick={() => onCancel(u.id)}
                  className="text-muted hover:text-red-400 transition-colors text-[11px] px-2 py-0.5 border border-border rounded hover:border-red-400/40"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={() => onDismiss(u.id)}
                className="text-muted hover:text-light transition-colors p-0.5 rounded"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Progress / status */}
          <div className="px-4 py-2.5">
            {u.status === "uploading" && (
              <>
                <div className="flex items-center justify-between text-[11px] text-muted mb-1.5">
                  <span>Uploading…</span>
                  <span>{u.progress}%</span>
                </div>
                <div className="w-full bg-border rounded-full h-1">
                  <div
                    className="bg-accent h-1 rounded-full transition-all duration-300"
                    style={{ width: `${u.progress}%` }}
                  />
                </div>
              </>
            )}
            {u.status === "done" && (
              <p className="text-accent text-xs">Upload complete</p>
            )}
            {u.status === "error" && (
              <p className="text-red-400 text-xs">{u.error || "Upload failed"}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Resource card ────────────────────────────────────────────────────────────

function ResourceCard({ resource, onDownload, onDelete, canDelete }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-5 hover:border-accent/30 transition-all flex items-start gap-4">
      <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
        <FileText size={18} className="text-accent" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-light text-sm font-semibold leading-snug flex-1">{resource.title}</h3>
          <Badge variant={typeVariant[resource.resource_type] || "gray"} className="flex-shrink-0 capitalize">
            {resource.resource_type}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted mt-1.5">
          <span>By {resource.uploaded_by_name}</span>
          <span>·</span>
          <span>{new Date(resource.created_at).toLocaleDateString()}</span>
          {resource.semester && <><span>·</span><span>Sem {resource.semester}</span></>}
          {resource.file_size_bytes && <><span>·</span><span>{fmt(resource.file_size_bytes)}</span></>}
        </div>
        {resource.description && (
          <p className="text-muted text-xs mt-2 line-clamp-1">{resource.description}</p>
        )}
        <div className="flex items-center gap-3 mt-3">
          <button
            onClick={() => onDownload(resource)}
            className="flex items-center gap-1.5 text-accent text-xs font-medium hover:underline"
          >
            <Download size={12} /> Download
          </button>
          {canDelete && (
            <button
              onClick={() => onDelete(resource.id)}
              className="flex items-center gap-1.5 text-red-400 text-xs hover:underline"
            >
              <Trash2 size={12} /> Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Upload modal ─────────────────────────────────────────────────────────────

function UploadModal({ open, onClose, onStartUpload }) {
  const [form, setForm] = useState({
    title: "", resource_type: "Notes", semester: "", year: "", description: "",
  });
  const [file, setFile] = useState(null);

  const reset = () => {
    setForm({ title: "", resource_type: "Notes", semester: "", year: "", description: "" });
    setFile(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) return;
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
    fd.append("file", file);
    // Hand off to parent immediately — modal closes, tracker panel shows
    onStartUpload(file.name, fd);
    reset();
    onClose();
  };

  const inputCls = "w-full bg-primary border border-border rounded-lg px-3 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Upload Resource">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-muted text-xs mb-1.5">Title *</label>
          <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Resource title..." className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-muted text-xs mb-1.5">Category</label>
            <select value={form.resource_type} onChange={(e) => setForm((f) => ({ ...f, resource_type: e.target.value }))}
              className={inputCls + " cursor-pointer"}>
              {RESOURCE_TYPES.filter((t) => t.id !== "all").map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-muted text-xs mb-1.5">Year</label>
            <input value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
              placeholder="e.g. 2024" className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-muted text-xs mb-1.5">Semester</label>
          <input value={form.semester} onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
            placeholder="e.g. II" className={inputCls} />
        </div>
        <div>
          <label className="block text-muted text-xs mb-1.5">Description</label>
          <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={2} placeholder="Brief description..." className={inputCls + " resize-none"} />
        </div>
        {/* File picker */}
        <div
          className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-accent/40 transition-colors cursor-pointer"
          onClick={() => document.getElementById("rh-file-input").click()}
        >
          <Upload size={22} className="text-muted mx-auto mb-2" />
          {file ? (
            <div>
              <p className="text-accent text-sm font-medium">{file.name}</p>
              <p className="text-muted text-xs mt-1">{fmt(file.size)}</p>
            </div>
          ) : (
            <>
              <p className="text-muted text-sm">Click or drag file here</p>
              <p className="text-muted text-xs mt-1">PDF, ZIP, DOCX, PPTX — up to 50 MB</p>
            </>
          )}
          <input id="rh-file-input" type="file" className="hidden"
            accept=".pdf,.docx,.pptx,.zip,.xlsx,.txt,.png,.jpg,.jpeg"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setFile(f);
              // Pre-fill title from filename if not already typed
              if (f) setForm((prev) => ({ ...prev, title: prev.title || f.name.replace(/\.[^/.]+$/, "") }));
            }} />
        </div>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" size="sm" type="button" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button variant="primary" size="sm" type="submit" disabled={!file || !form.title}>
            <Upload size={13} /> Upload
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ── Main ResourceHub ─────────────────────────────────────────────────────────

export function ResourceHub() {
  const { user } = useAuth();
  const addToast = useToast();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [uploadOpen, setUploadOpen] = useState(false);

  // Active uploads tracked separately from the modal
  const [uploads, setUploads] = useState([]); // {id, name, progress, status, ctrl, error}

  const PAGE = 20;
  const canUpload = CAN_UPLOAD.includes(user?.role);

  const load = useCallback(async (skip = 0, append = false) => {
    if (skip === 0) setLoading(true); else setLoadingMore(true);
    try {
      const params = { limit: PAGE, skip };
      if (filterType !== "all") params.resource_type = filterType;
      if (search) params.search = search;
      const res = await resourcesApi.list(params);
      const data = res.data;
      setResources((prev) => append ? [...prev, ...data] : data);
      setHasMore(data.length === PAGE);
    } catch {
      addToast("Failed to load resources", "error");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filterType, search]);

  useEffect(() => { load(0, false); }, [load]);

  // Start upload — closes modal immediately, tracks in panel
  const handleStartUpload = (filename, formData) => {
    const id = Date.now();
    const ctrl = new AbortController();

    setUploads((prev) => [...prev, { id, name: filename, progress: 0, status: "uploading", ctrl }]);

    resourcesApi.upload(formData, {
      onProgress: (pct) =>
        setUploads((prev) => prev.map((u) => u.id === id ? { ...u, progress: pct } : u)),
      signal: ctrl.signal,
    })
      .then((res) => {
        setUploads((prev) => prev.map((u) => u.id === id ? { ...u, status: "done", progress: 100 } : u));
        setResources((prev) => [res.data, ...prev]);
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED" || err.name === "CanceledError") {
          setUploads((prev) => prev.filter((u) => u.id !== id));
        } else {
          const msg = err.response?.data?.detail || "Upload failed";
          setUploads((prev) => prev.map((u) => u.id === id ? { ...u, status: "error", error: msg } : u));
          addToast(msg, "error");
        }
      });
  };

  const cancelUpload = (id) => {
    const u = uploads.find((x) => x.id === id);
    if (u) u.ctrl.abort();
  };

  const dismissUpload = (id) =>
    setUploads((prev) => prev.filter((u) => u.id !== id));

  const handleDownload = async (resource) => {
    try {
      const res = await resourcesApi.download(resource.id);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a"); a.href = url; a.download = resource.title; a.click();
      URL.revokeObjectURL(url);
    } catch {
      addToast("Download failed", "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      await resourcesApi.delete(id);
      setResources((prev) => prev.filter((r) => r.id !== id));
      addToast("Resource deleted.", "success");
    } catch { addToast("Delete failed.", "error"); }
  };

  const canDelete = (r) =>
    ["Admin", "Moderator", "CIR Head"].includes(user?.role) || r.uploaded_by_id === user?.id;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-muted text-sm">
          {loading ? "Loading…" : `${resources.length} resource${resources.length !== 1 ? "s" : ""}`}
        </p>
        {canUpload && (
          <Button variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
            <Upload size={14} /> Upload Resource
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources..."
            className="w-full bg-surface border border-border rounded-lg pl-9 pr-4 py-2.5 text-sm text-light focus:outline-none focus:border-accent"
          />
        </div>
        <select
          value={filterType} onChange={(e) => setFilterType(e.target.value)}
          className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent cursor-pointer"
        >
          {RESOURCE_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : resources.length === 0 ? (
        <div className="text-center py-16 bg-surface border border-border rounded-xl">
          <FileText size={40} className="text-muted mx-auto mb-3" />
          <p className="text-light font-semibold">No resources found</p>
          <p className="text-muted text-sm mt-1">Try adjusting your filters or upload the first resource.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {resources.map((r) => (
            <ResourceCard
              key={r.id} resource={r}
              onDownload={handleDownload} onDelete={handleDelete}
              canDelete={canDelete(r)}
            />
          ))}
          {hasMore && (
            <button
              onClick={() => load(resources.length, true)} disabled={loadingMore}
              className="w-full py-3 text-accent text-sm font-medium border border-accent/20 rounded-xl hover:bg-accent/5 transition-colors disabled:opacity-60"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          )}
        </div>
      )}

      {/* Upload modal */}
      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onStartUpload={handleStartUpload}
      />

      {/* Upload tracker panel — bottom right */}
      <UploadTracker uploads={uploads} onCancel={cancelUpload} onDismiss={dismissUpload} />
    </div>
  );
}

export default ResourceHub;
