// Resource Hub — searchable, filterable resource library with upload modal.
import { useState, useMemo } from "react";
import {
  Search, Upload, FileText, Download, Eye, X, Filter
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { portalResources, resourceTypes } from "../../data/portalResources";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";

const categoryVariant = {
  timetable: "blue",
  question_paper: "amber",
  notes: "teal",
  ppt: "blue",
  report: "gray",
  research_paper: "teal",
  thesis: "amber",
  other: "gray",
};

function ResourceCard({ resource }) {
  const addToast = useToast();
  return (
    <div className="bg-surface border border-border rounded-xl p-5 hover:border-accent/30 transition-all duration-200 flex items-start gap-4">
      <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
        <FileText size={18} className="text-accent" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-light text-sm font-semibold leading-snug flex-1">{resource.title}</h3>
          <Badge variant={categoryVariant[resource.type] || "gray"} className="flex-shrink-0 capitalize">
            {resource.type.replace("_", " ")}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted mt-1.5">
          <span>By {resource.uploadedBy}</span>
          <span>·</span>
          <span>{resource.date}</span>
          {resource.semester && <><span>·</span><span>Sem {resource.semester}</span></>}
          <span>·</span>
          <span>{resource.size}</span>
        </div>
        {resource.description && (
          <p className="text-muted text-xs mt-2 line-clamp-1">{resource.description}</p>
        )}
        <div className="flex items-center gap-2 mt-3">
          <button
            onClick={() => addToast(`Downloading: ${resource.title}`, "info")}
            className="flex items-center gap-1.5 text-accent text-xs font-medium hover:underline"
          >
            <Download size={12} /> Download
          </button>
          <span className="text-border">|</span>
          <button
            onClick={() => addToast(`Opening: ${resource.title}`, "info")}
            className="flex items-center gap-1.5 text-muted text-xs hover:text-light transition-colors"
          >
            <Eye size={12} /> View
          </button>
        </div>
      </div>
    </div>
  );
}

function UploadModal({ isOpen, onClose }) {
  const addToast = useToast();
  const { user } = useAuth();
  const [form, setForm] = useState({ title: "", type: "notes", semester: "", year: "", description: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    onClose();
    addToast("Resource uploaded successfully!", "success");
    setForm({ title: "", type: "notes", semester: "", year: "", description: "" });
  };

  const inputCls = "w-full bg-primary border border-border rounded-lg px-3 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Upload Resource">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-muted text-xs mb-1.5">Title *</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Resource title..." className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-muted text-xs mb-1.5">Category *</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={inputCls + " cursor-pointer"}>
              {resourceTypes.filter((t) => t.id !== "all").map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-muted text-xs mb-1.5">Year</label>
            <input value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="e.g. 2024" className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-muted text-xs mb-1.5">Semester</label>
          <input value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} placeholder="e.g. II" className={inputCls} />
        </div>
        <div>
          <label className="block text-muted text-xs mb-1.5">Description</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Brief description..." className={inputCls + " resize-none"} />
        </div>
        <div className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-accent/40 transition-colors cursor-pointer">
          <Upload size={24} className="text-muted mx-auto mb-2" />
          <p className="text-muted text-sm">Drag & drop file here, or click to select</p>
          <p className="text-muted text-xs mt-1">PDF, ZIP, DOCX, PPTX up to 50MB</p>
        </div>
        <button type="submit" className="w-full bg-accent text-primary font-semibold py-2.5 rounded-lg hover:bg-accent/90 transition-colors shadow-teal-glow">
          Upload Resource
        </button>
      </form>
    </Modal>
  );
}

export function ResourceHub() {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterSemester, setFilterSemester] = useState("all");
  const [uploadOpen, setUploadOpen] = useState(false);

  const semesters = [...new Set(portalResources.map((r) => r.semester).filter(Boolean))].sort();

  const filtered = useMemo(() => {
    return portalResources.filter((r) => {
      const matchSearch = r.title.toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === "all" || r.type === filterType;
      const matchSem = filterSemester === "all" || r.semester === filterSemester;
      return matchSearch && matchType && matchSem;
    });
  }, [search, filterType, filterSemester]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-muted text-sm">{filtered.length} resource{filtered.length !== 1 ? "s" : ""} found</p>
        <button
          onClick={() => setUploadOpen(true)}
          className="flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors shadow-teal-glow"
        >
          <Upload size={15} /> Upload Resource
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search resources..." className="w-full bg-surface border border-border rounded-lg pl-9 pr-4 py-2.5 text-sm text-light focus:outline-none focus:border-accent transition-colors" />
        </div>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent cursor-pointer">
          {resourceTypes.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        <select value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)} className="bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-light focus:outline-none focus:border-accent cursor-pointer">
          <option value="all">All Semesters</option>
          {semesters.map((s) => <option key={s} value={s}>Semester {s}</option>)}
        </select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-surface border border-border rounded-xl">
          <FileText size={40} className="text-muted mx-auto mb-3" />
          <p className="text-light font-semibold">No resources found</p>
          <p className="text-muted text-sm mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => <ResourceCard key={r.id} resource={r} />)}
        </div>
      )}

      <UploadModal isOpen={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}

export default ResourceHub;
