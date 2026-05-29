import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Upload, FileText, Download, Trash2, HardDrive } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { resourcesApi } from "../../lib/api";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import { useToast } from "../../components/ui/Toast";
import { SkeletonCard } from "../../components/ui/Skeleton";

const typeVariant = {
  Notes: "teal", Timetable: "blue", "Question Paper": "amber",
  PPT: "blue", Report: "gray", "Research Paper": "teal", Thesis: "amber", Other: "gray",
};

function fmt(bytes) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function RepoCard({ resource, onDownload, onDelete }) {
  return (
    <div className="flex items-start gap-4 bg-primary border border-border rounded-xl p-4 hover:border-accent/30 transition-colors">
      <div className="w-9 h-9 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
        <FileText size={16} className="text-accent" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-light text-sm font-medium leading-snug">{resource.title}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-1">
          <span>{new Date(resource.created_at).toLocaleDateString()}</span>
          {resource.file_size_bytes && <><span>·</span><span>{fmt(resource.file_size_bytes)}</span></>}
          <Badge variant={typeVariant[resource.resource_type] || "gray"}>{resource.resource_type}</Badge>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button onClick={() => onDownload(resource)} className="text-muted hover:text-accent transition-colors" title="Download">
          <Download size={15} />
        </button>
        <button onClick={() => onDelete(resource.id)} className="text-muted hover:text-red-400 transition-colors" title="Delete">
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}

export function MyRepository() {
  const { user } = useAuth();
  const addToast = useToast();
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalBytes, setTotalBytes] = useState(0);

  useEffect(() => {
    if (!user) return;
    resourcesApi.list({ uploaded_by_id: user.id, limit: 200 })
      .then((r) => {
        setUploads(r.data);
        setTotalBytes(r.data.reduce((s, x) => s + (x.file_size_bytes || 0), 0));
      })
      .catch(() => addToast("Failed to load repository", "error"))
      .finally(() => setLoading(false));
  }, [user]);

  const handleDownload = async (resource) => {
    try {
      const res = await resourcesApi.download(resource.id);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a"); a.href = url; a.download = resource.title; a.click();
      URL.revokeObjectURL(url);
    } catch { addToast("Download failed", "error"); }
  };

  const handleDelete = async (id) => {
    try {
      await resourcesApi.delete(id);
      const deleted = uploads.find((r) => r.id === id);
      setUploads((prev) => prev.filter((r) => r.id !== id));
      setTotalBytes((b) => b - (deleted?.file_size_bytes || 0));
      addToast("Resource deleted.", "success");
    } catch { addToast("Delete failed.", "error"); }
  };

  const usedMB = (totalBytes / (1024 * 1024)).toFixed(1);
  const quota = 500;
  const pct = Math.min((totalBytes / (quota * 1024 * 1024)) * 100, 100);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Storage usage */}
      <div className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center gap-3 mb-3">
          <HardDrive size={18} className="text-accent" />
          <h3 className="font-heading font-semibold text-light">My Uploads</h3>
          <span className="text-muted text-xs ml-auto">{uploads.length} file{uploads.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="w-full bg-border rounded-full h-1.5 mb-2">
          <div className="bg-accent h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-muted text-xs">{usedMB} MB used · quota {quota} MB</p>
      </div>

      {/* Upload link */}
      <div className="flex justify-end">
        <Link to="/portal/resources">
          <Button variant="primary" size="sm">
            <Upload size={14} /> Upload New Resource
          </Button>
        </Link>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : uploads.length === 0 ? (
        <div className="text-center py-14 bg-surface border border-dashed border-border rounded-xl">
          <Upload size={36} className="text-muted mx-auto mb-3" />
          <p className="text-light font-semibold">No uploads yet</p>
          <p className="text-muted text-sm mt-1">Resources you upload will appear here.</p>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
          {uploads.map((r) => (
            <RepoCard key={r.id} resource={r} onDownload={handleDownload} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyRepository;
