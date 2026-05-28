// My Repository — personal uploads and saved resources, storage usage bar.
import { useState } from "react";
import { Upload, Bookmark, FileText, Download, HardDrive } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { portalResources } from "../../data/portalResources";
import Badge from "../../components/ui/Badge";
import { useToast } from "../../components/ui/Toast";

const categoryVariant = {
  timetable: "blue", question_paper: "amber", notes: "teal",
  ppt: "blue", report: "gray", research_paper: "teal", thesis: "amber", other: "gray",
};

function EmptyState({ icon: Icon, message, cta, onCta }) {
  return (
    <div className="text-center py-12 bg-surface border border-dashed border-border rounded-xl">
      <Icon size={36} className="text-muted mx-auto mb-3" />
      <p className="text-light font-semibold mb-1">{message}</p>
      {cta && <button onClick={onCta} className="text-accent text-sm font-medium hover:underline mt-2">{cta}</button>}
    </div>
  );
}

function RepoResourceCard({ resource }) {
  const addToast = useToast();
  return (
    <div className="flex items-start gap-4 bg-primary border border-border rounded-xl p-4 hover:border-accent/30 transition-colors">
      <div className="w-9 h-9 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
        <FileText size={16} className="text-accent" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-light text-sm font-medium leading-snug">{resource.title}</p>
        <div className="flex flex-wrap gap-2 text-xs text-muted mt-1">
          <span>{resource.date}</span>
          <span>·</span>
          <span>{resource.size}</span>
          <Badge variant={categoryVariant[resource.type] || "gray"} className="ml-1">
            {resource.type.replace("_", " ")}
          </Badge>
        </div>
      </div>
      <button
        onClick={() => addToast(`Downloading: ${resource.title}`, "info")}
        className="flex-shrink-0 text-muted hover:text-accent transition-colors"
      >
        <Download size={15} />
      </button>
    </div>
  );
}

export function MyRepository() {
  const { user } = useAuth();
  const [tab, setTab] = useState("uploads");
  const addToast = useToast();

  const myUploads = portalResources.filter((r) => r.uploadedBy === user?.name);
  const savedResources = portalResources.slice(0, 3);

  const usedMB = 2.3;
  const totalMB = 500;
  const usagePercent = (usedMB / totalMB) * 100;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Storage usage */}
      <div className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center gap-3 mb-3">
          <HardDrive size={18} className="text-accent" />
          <h3 className="font-heading font-semibold text-light">Storage Usage</h3>
        </div>
        <div className="w-full bg-border rounded-full h-2 mb-2">
          <div
            className="bg-accent h-2 rounded-full transition-all"
            style={{ width: `${usagePercent}%` }}
          />
        </div>
        <p className="text-muted text-xs">
          {usedMB} MB used of {totalMB} MB
          <span className="ml-2 text-accent">({usagePercent.toFixed(1)}%)</span>
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {[
          { id: "uploads", label: "My Uploads", icon: Upload },
          { id: "saved", label: "Saved Resources", icon: Bookmark },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all
              ${tab === id
                ? "bg-accent/10 text-accent border border-accent/40"
                : "text-muted border border-border hover:border-accent/30 hover:text-light"
              }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
        <button
          onClick={() => addToast("Upload feature coming soon!", "info")}
          className="ml-auto flex items-center gap-2 bg-accent text-primary font-semibold px-4 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors"
        >
          <Upload size={14} /> Upload New
        </button>
      </div>

      {/* Content */}
      {tab === "uploads" ? (
        myUploads.length === 0 ? (
          <EmptyState
            icon={Upload}
            message="No uploads yet"
            cta="Upload your first resource"
            onCta={() => addToast("Upload feature coming soon!", "info")}
          />
        ) : (
          <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
            <p className="text-muted text-xs mb-2">{myUploads.length} uploaded resource{myUploads.length !== 1 ? "s" : ""}</p>
            {myUploads.map((r) => <RepoResourceCard key={r.id} resource={r} />)}
          </div>
        )
      ) : (
        savedResources.length === 0 ? (
          <EmptyState icon={Bookmark} message="No saved resources" cta="Browse Resource Hub" />
        ) : (
          <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
            <p className="text-muted text-xs mb-2">{savedResources.length} saved resource{savedResources.length !== 1 ? "s" : ""}</p>
            {savedResources.map((r) => <RepoResourceCard key={r.id} resource={r} />)}
          </div>
        )
      )}
    </div>
  );
}

export default MyRepository;
