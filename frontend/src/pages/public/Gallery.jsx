// Gallery page — masonry grid with category filter and fullscreen lightbox.
import { useState } from "react";
import { X, ChevronLeft, ChevronRight, Image } from "lucide-react";
import PageHero from "../../components/ui/PageHero";
import { galleryItems, galleryCategories } from "../../data/gallery";

function Lightbox({ item, items, onClose, onPrev, onNext }) {
  if (!item) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm" onClick={onClose}>
      <button
        onClick={(e) => { e.stopPropagation(); onPrev(); }}
        className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-surface/80 border border-border rounded-full flex items-center justify-center text-muted hover:text-light transition-colors z-10"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onNext(); }}
        className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-surface/80 border border-border rounded-full flex items-center justify-center text-muted hover:text-light transition-colors z-10"
      >
        <ChevronRight size={20} />
      </button>
      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-10 h-10 bg-surface/80 border border-border rounded-full flex items-center justify-center text-muted hover:text-light transition-colors"
      >
        <X size={18} />
      </button>
      <div
        className="flex flex-col items-center gap-4 max-w-3xl w-full mx-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`w-full aspect-video ${item.color} rounded-2xl flex items-center justify-center border border-border/50`}>
          <div className="flex flex-col items-center gap-3 opacity-60">
            <Image size={48} className="text-white" />
            <p className="text-white text-sm">{item.title}</p>
          </div>
        </div>
        <div className="text-center">
          <p className="text-light font-semibold">{item.title}</p>
          <p className="text-muted text-sm mt-1">{item.description}</p>
          <p className="text-muted text-xs mt-1">{item.year}</p>
        </div>
      </div>
    </div>
  );
}

export function Gallery() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [lightboxItem, setLightboxItem] = useState(null);

  const filtered = activeCategory === "all"
    ? galleryItems
    : galleryItems.filter((i) => i.category === activeCategory);

  const currentIndex = lightboxItem ? filtered.findIndex((i) => i.id === lightboxItem.id) : -1;
  const prev = () => setLightboxItem(filtered[(currentIndex - 1 + filtered.length) % filtered.length]);
  const next = () => setLightboxItem(filtered[(currentIndex + 1) % filtered.length]);

  return (
    <div className="bg-primary min-h-screen">
      <PageHero
        title="Gallery"
        subtitle="Moments from CIR workshops, lab sessions, competitions, and events."
        crumbs={[{ label: "Gallery" }]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          {galleryCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all
                ${activeCategory === cat.id
                  ? "bg-accent/10 text-accent border border-accent/40"
                  : "text-muted border border-border hover:border-accent/30 hover:text-light"
                }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Masonry grid */}
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => setLightboxItem(item)}
              className="break-inside-avoid cursor-pointer group relative overflow-hidden rounded-xl border border-border hover:border-accent/50 transition-all duration-200"
            >
              <div className={`${item.color} aspect-video flex items-center justify-center`}>
                <Image size={32} className="text-white/30 group-hover:text-white/50 transition-colors" />
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-200">
                <p className="text-light text-sm font-medium">{item.title}</p>
                <p className="text-muted text-xs">{item.year}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {lightboxItem && (
        <Lightbox item={lightboxItem} items={filtered} onClose={() => setLightboxItem(null)} onPrev={prev} onNext={next} />
      )}
    </div>
  );
}

export default Gallery;
