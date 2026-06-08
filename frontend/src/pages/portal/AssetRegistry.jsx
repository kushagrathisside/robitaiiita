import { useState, useEffect, useCallback } from "react";
import { Package, Plus, Edit2, Trash2, Save } from "lucide-react";
import { assetApi } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/Toast";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import { SkeletonCard } from "../../components/ui/Skeleton";

const CATEGORIES = ["Robot", "Computer", "Component", "Sensor", "Tool", "Other"];
const CONDITIONS = ["Good", "Fair", "Needs Repair", "Retired"];
const PAGE = 20;

const WRITE_ROLES = ["Lab Assistant", "CIR Head", "Admin"];

const conditionVariant = {
  Good: "teal", Fair: "blue", "Needs Repair": "amber", Retired: "gray",
};
const categoryVariant = {
  Robot: "teal", Computer: "blue", Component: "amber",
  Sensor: "blue", Tool: "gray", Other: "gray",
};

const inp = "w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent transition-colors";
const EMPTY_FORM = {
  name: "", category: "Other", description: "", model_number: "",
  serial_number: "", location: "", condition: "Good",
  acquired_on: "", assigned_to_name: "", notes: "",
};

function AssetCard({ asset, canWrite, onEdit, onDelete }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
            <Package size={16} className="text-accent" />
          </div>
          <div>
            <p className="text-light text-sm font-semibold">{asset.name}</p>
            {asset.model_number && <p className="text-muted text-xs">{asset.model_number}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={categoryVariant[asset.category] || "gray"}>{asset.category}</Badge>
          <Badge variant={conditionVariant[asset.condition] || "gray"}>{asset.condition}</Badge>
        </div>
      </div>
      {asset.description && <p className="text-muted text-xs mb-3 leading-relaxed">{asset.description}</p>}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-3">
        {asset.location && (
          <span className="text-muted"><span className="text-light/50">Location: </span>{asset.location}</span>
        )}
        {asset.serial_number && (
          <span className="text-muted"><span className="text-light/50">S/N: </span>{asset.serial_number}</span>
        )}
        {asset.assigned_to_name && (
          <span className="text-muted col-span-2"><span className="text-light/50">Assigned: </span>{asset.assigned_to_name}</span>
        )}
        {asset.acquired_on && (
          <span className="text-muted"><span className="text-light/50">Acquired: </span>{asset.acquired_on.split("T")[0]}</span>
        )}
      </div>
      {asset.notes && <p className="text-muted text-xs italic border-t border-border pt-2 mt-2">{asset.notes}</p>}
      {canWrite && (
        <div className="flex gap-2 mt-3 pt-3 border-t border-border">
          <button onClick={() => onEdit(asset)}
            className="flex items-center gap-1.5 text-xs text-muted hover:text-accent transition-colors">
            <Edit2 size={12} /> Edit
          </button>
          <button onClick={() => onDelete(asset)}
            className="flex items-center gap-1.5 text-xs text-muted hover:text-red-400 transition-colors ml-auto">
            <Trash2 size={12} /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

function AssetFormModal({ open, onClose, initial, onSave }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const addToast = useToast();

  useEffect(() => { queueMicrotask(() => setForm(initial || EMPTY_FORM)); }, [initial]);

  const update = (f) => (e) => setForm((p) => ({ ...p, [f]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim()) { addToast("Name is required.", "error"); return; }
    setSaving(true);
    try {
      await onSave({ ...form, acquired_on: form.acquired_on || null });
      onClose();
    } catch { addToast("Save failed.", "error"); }
    finally { setSaving(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? "Edit Asset" : "Add Asset"} maxWidth="max-w-xl">
      <div className="space-y-3">
        <div>
          <label className="block text-muted text-xs mb-1">Name *</label>
          <input value={form.name} onChange={update("name")} placeholder="e.g. TurtleBot 3" className={inp} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-muted text-xs mb-1">Category</label>
            <select value={form.category} onChange={update("category")}
              className="w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent">
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-muted text-xs mb-1">Condition</label>
            <select value={form.condition} onChange={update("condition")}
              className="w-full bg-primary border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent">
              {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-muted text-xs mb-1">Model Number</label>
            <input value={form.model_number} onChange={update("model_number")} className={inp} />
          </div>
          <div>
            <label className="block text-muted text-xs mb-1">Serial Number</label>
            <input value={form.serial_number} onChange={update("serial_number")} className={inp} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-muted text-xs mb-1">Location</label>
            <input value={form.location} onChange={update("location")} placeholder="e.g. Lab Room 205" className={inp} />
          </div>
          <div>
            <label className="block text-muted text-xs mb-1">Acquired On</label>
            <input type="date" value={form.acquired_on} onChange={update("acquired_on")} className={inp} />
          </div>
        </div>
        <div>
          <label className="block text-muted text-xs mb-1">Assigned To</label>
          <input value={form.assigned_to_name} onChange={update("assigned_to_name")} placeholder="Name of person / group" className={inp} />
        </div>
        <div>
          <label className="block text-muted text-xs mb-1">Description</label>
          <textarea value={form.description} onChange={update("description")} rows={2}
            className={`${inp} resize-none`} />
        </div>
        <div>
          <label className="block text-muted text-xs mb-1">Notes</label>
          <textarea value={form.notes} onChange={update("notes")} rows={2}
            className={`${inp} resize-none`} placeholder="Any additional notes..." />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : <><Save size={13} /> Save</>}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function AssetRegistry() {
  const { user } = useAuth();
  const addToast = useToast();
  const canWrite = WRITE_ROLES.includes(user?.role);

  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [filterCond, setFilterCond] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback((skip = 0, append = false) => { (async () => {
    if (skip === 0) setLoading(true); else setLoadingMore(true);
    try {
      const params = { limit: PAGE, skip };
      if (filterCat !== "all") params.category = filterCat;
      if (filterCond !== "all") params.condition = filterCond;
      if (search) params.search = search;
      const { data } = await assetApi.list(params);
      setAssets((prev) => append ? [...prev, ...data] : data);
      setHasMore(data.length === PAGE);
    } catch { addToast("Failed to load assets", "error"); }
    finally { setLoading(false); setLoadingMore(false); }
  })(); }, [filterCat, filterCond, search]);

  useEffect(() => { load(0); }, [load]);

  const handleSave = async (form) => {
    if (editing?.id) {
      const { data } = await assetApi.update(editing.id, form);
      setAssets((prev) => prev.map((a) => a.id === data.id ? data : a));
      addToast("Asset updated.", "success");
    } else {
      const { data } = await assetApi.create(form);
      setAssets((prev) => [data, ...prev]);
      addToast("Asset added.", "success");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await assetApi.delete(deleteTarget.id);
      setAssets((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      addToast("Asset deleted.", "success");
    } catch { addToast("Delete failed.", "error"); }
    finally { setDeleteTarget(null); }
  };

  const openAdd = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (a) => { setEditing(a); setModalOpen(true); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading font-bold text-light text-2xl">Asset Registry</h1>
          <p className="text-muted text-sm mt-0.5">Lab hardware, equipment, and institutional assets</p>
        </div>
        {canWrite && (
          <Button variant="primary" size="sm" onClick={openAdd}>
            <Plus size={14} /> Add Asset
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search assets…"
          className="bg-surface border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent w-56 transition-colors" />
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}
          className="bg-surface border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent">
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={filterCond} onChange={(e) => setFilterCond(e.target.value)}
          className="bg-surface border border-border rounded-lg px-3 py-2 text-light text-sm focus:outline-none focus:border-accent">
          <option value="all">All Conditions</option>
          {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Asset grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : assets.length === 0 ? (
        <div className="text-center py-16">
          <Package size={40} className="text-muted mx-auto mb-3" />
          <p className="text-muted text-sm">No assets found.</p>
          {canWrite && <p className="text-muted text-xs mt-1">Click "Add Asset" to register the first one.</p>}
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 gap-4">
            {assets.map((a) => (
              <AssetCard key={a.id} asset={a} canWrite={canWrite}
                onEdit={openEdit} onDelete={setDeleteTarget} />
            ))}
          </div>
          {hasMore && (
            <div className="text-center">
              <Button variant="outline" size="sm" onClick={() => load(assets.length, true)} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
        </>
      )}

      {/* Add / Edit modal */}
      <AssetFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={editing ? {
          name: editing.name, category: editing.category,
          description: editing.description || "", model_number: editing.model_number || "",
          serial_number: editing.serial_number || "", location: editing.location || "",
          condition: editing.condition, acquired_on: editing.acquired_on?.split("T")[0] || "",
          assigned_to_name: editing.assigned_to_name || "", notes: editing.notes || "",
          id: editing.id,
        } : null}
        onSave={handleSave}
      />

      {/* Delete confirm */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Asset" maxWidth="max-w-sm">
        <p className="text-muted text-sm mb-5">
          Delete <span className="text-light font-medium">{deleteTarget?.name}</span>? This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" size="sm" onClick={handleDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}

export default AssetRegistry;
