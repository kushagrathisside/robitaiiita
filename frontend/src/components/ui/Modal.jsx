// Dark overlay modal with close on escape key and overlay click.
import { useEffect } from "react";
import { X } from "lucide-react";

export function Modal({ open, isOpen, onClose, title, children, maxWidth = "max-w-lg" }) {
  // Accept both `open` (preferred) and `isOpen` (legacy) prop names
  const visible = open ?? isOpen;

  useEffect(() => {
    const handleKey = (e) => { if (e.key === "Escape") onClose(); };
    if (visible) {
      document.addEventListener("keydown", handleKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className={`relative bg-surface border border-border rounded-2xl w-full ${maxWidth} shadow-2xl z-10`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-border">
            <h2 className="text-xl font-heading font-semibold text-light">{title}</h2>
            <button
              onClick={onClose}
              className="text-muted hover:text-light transition-colors p-1 rounded-lg hover:bg-white/10"
            >
              <X size={20} />
            </button>
          </div>
        )}
        {!title && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-muted hover:text-light transition-colors p-1 rounded-lg hover:bg-white/10 z-10"
          >
            <X size={20} />
          </button>
        )}
        <div className="px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

export default Modal;
