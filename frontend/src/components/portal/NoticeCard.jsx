// Individual notice card with expand/collapse and read state.
import { useState } from "react";
import { Pin, ChevronDown, ChevronUp } from "lucide-react";
import Badge from "../ui/Badge";

const categoryVariants = {
  Deadline: "red",
  Event: "teal",
  Announcement: "blue",
  Opportunity: "amber",
};

export function NoticeCard({ notice, onMarkRead }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`
        bg-surface border rounded-xl p-5 transition-all duration-200
        ${notice.pinned ? "border-accent/50" : "border-border"}
        ${!notice.read ? "bg-accent/5" : ""}
      `}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {!notice.read && (
            <div className="w-2 h-2 bg-accent rounded-full mt-2 flex-shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              {notice.pinned && (
                <Pin size={13} className="text-accent flex-shrink-0" />
              )}
              <h3 className="text-light font-semibold text-sm leading-snug">{notice.title}</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>{notice.postedBy}</span>
              <span>·</span>
              <span>{notice.postedByRole}</span>
              <span>·</span>
              <span>{notice.date} at {notice.time}</span>
            </div>
          </div>
        </div>
        <Badge variant={categoryVariants[notice.category] || "gray"} className="flex-shrink-0">
          {notice.category}
        </Badge>
      </div>

      {expanded && (
        <p className="text-muted text-sm leading-relaxed mt-3 border-t border-border pt-3 whitespace-pre-line">
          {notice.body}
        </p>
      )}

      <div className="flex items-center gap-4 mt-3">
        <button
          onClick={() => {
            setExpanded((p) => !p);
            if (!notice.read) onMarkRead?.(notice.id);
          }}
          className="flex items-center gap-1.5 text-accent text-xs font-medium hover:text-accent/80 transition-colors"
        >
          {expanded ? (
            <><ChevronUp size={13} /> Show Less</>
          ) : (
            <><ChevronDown size={13} /> Show More</>
          )}
        </button>
      </div>
    </div>
  );
}

export default NoticeCard;
