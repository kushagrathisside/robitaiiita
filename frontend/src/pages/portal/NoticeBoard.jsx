// Notice Board — pinned notices at top, all notices with read state tracking.
import { useState } from "react";
import { Bell, Pin } from "lucide-react";
import { notices as initialNotices } from "../../data/notices";
import { NoticeCard } from "../../components/portal/NoticeCard";

export function NoticeBoard() {
  const [noticeList, setNoticeList] = useState(initialNotices);

  const markRead = (id) => {
    setNoticeList((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  const pinned = noticeList.filter((n) => n.pinned);
  const regular = noticeList.filter((n) => !n.pinned).sort((a, b) => new Date(b.date) - new Date(a.date));
  const unread = noticeList.filter((n) => !n.read).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header stats */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 bg-accent/10 border border-accent/30 rounded-xl px-4 py-2">
          <Bell size={15} className="text-accent" />
          <span className="text-accent text-sm font-semibold">{unread} unread</span>
        </div>
        <p className="text-muted text-sm">{noticeList.length} total notices</p>
      </div>

      {/* Pinned notices */}
      {pinned.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Pin size={13} className="text-accent" />
            <p className="text-muted text-xs font-medium uppercase tracking-wider">Pinned</p>
          </div>
          <div className="space-y-3">
            {pinned.map((notice) => (
              <NoticeCard key={notice.id} notice={notice} onMarkRead={markRead} />
            ))}
          </div>
        </div>
      )}

      {/* All notices */}
      <div>
        <p className="text-muted text-xs font-medium uppercase tracking-wider mb-3">All Notices</p>
        {regular.length === 0 ? (
          <div className="text-center py-12 bg-surface border border-border rounded-xl">
            <Bell size={32} className="text-muted mx-auto mb-3" />
            <p className="text-light font-semibold">No notices yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {regular.map((notice) => (
              <NoticeCard key={notice.id} notice={notice} onMarkRead={markRead} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default NoticeBoard;
