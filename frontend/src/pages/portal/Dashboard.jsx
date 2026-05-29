import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FlaskConical, BookOpen, Bell, Users, Upload, ArrowRight,
  FileText, Pin, Clock, Calendar,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { noticesApi, resourcesApi, researchGroupsApi, eventsApi } from "../../lib/api";
import DashboardCard from "../../components/portal/DashboardCard";
import Badge from "../../components/ui/Badge";
import { SkeletonCard } from "../../components/ui/Skeleton";

const eventTypeVariant = { Deadline: "red", Event: "teal", Workshop: "blue" };

export function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [resourceCount, setResourceCount] = useState(0);
  const [recentNotices, setRecentNotices] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [noticesRes, resourcesRes, eventsRes] = await Promise.all([
          noticesApi.list({ limit: 5 }),
          resourcesApi.list({ limit: 1 }),
          eventsApi.list({ upcoming_only: true, limit: 4 }),
        ]);
        setUpcomingEvents(eventsRes.data);
        const notices = noticesRes.data;
        setRecentNotices(notices.slice(0, 3));
        setUnreadCount(notices.filter((n) => !n.is_read).length);

        // resources endpoint returns X-Total-Count header or we estimate from length
        const totalHeader = resourcesRes.headers["x-total-count"];
        setResourceCount(totalHeader ? parseInt(totalHeader) : resourcesRes.data.length);

        if (user.research_group_id) {
          const groupRes = await researchGroupsApi.get(user.research_group_id);
          setGroup(groupRes.data);
        }
      } catch {
        // network error — show placeholders
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  if (loading) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Greeting */}
      <div>
        <h2 className="text-2xl font-heading font-bold text-light">
          Welcome back, {user?.name?.split(" ")[0]} 👋
        </h2>
        <p className="text-muted text-sm mt-1">
          <Badge variant="teal">{user?.role}</Badge>
        </p>
      </div>

      {/* Metrics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <DashboardCard
          title="My Research Group"
          value={group?.short_name || "—"}
          subtitle={group?.name || "Not assigned"}
          icon={FlaskConical}
          color="accent"
        />
        <DashboardCard
          title="Resources Available"
          value={resourceCount}
          subtitle="In Resource Hub"
          icon={BookOpen}
          color="blue"
        />
        <DashboardCard
          title="Unread Notices"
          value={unreadCount}
          subtitle="Requires attention"
          icon={Bell}
          color={unreadCount > 0 ? "red" : "accent"}
        />
        <DashboardCard
          title="Group Members"
          value={group?.member_count ?? "—"}
          subtitle="Active researchers"
          icon={Users}
          color="amber"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Notices as activity feed */}
        <div className="lg:col-span-2 bg-surface border border-border rounded-xl p-6">
          <h3 className="font-heading font-semibold text-light mb-5">Recent Notices</h3>
          {recentNotices.length === 0 ? (
            <p className="text-muted text-sm">No recent notices.</p>
          ) : (
            <div className="space-y-4">
              {recentNotices.map((n) => (
                <div key={n.id} className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                    {n.pinned ? <Pin size={14} className="text-accent" /> : <Bell size={14} className="text-accent" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-light text-sm font-medium">{n.title}</p>
                    <p className="text-muted text-xs mt-0.5">
                      {n.category} · {n.posted_by} · {new Date(n.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {!n.is_read && (
                    <span className="w-2 h-2 rounded-full bg-accent flex-shrink-0 mt-2" />
                  )}
                </div>
              ))}
            </div>
          )}
          <Link to="/portal/notices" className="text-accent text-sm hover:underline mt-4 inline-block">
            View all notices →
          </Link>
        </div>

        {/* Upcoming events */}
        <div className="bg-surface border border-border rounded-xl p-6">
          <h3 className="font-heading font-semibold text-light mb-5 flex items-center gap-2">
            <Calendar size={16} className="text-accent" /> Upcoming
          </h3>
          {upcomingEvents.length === 0 ? (
            <p className="text-muted text-sm">No upcoming events.</p>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((ev) => {
                const variant = { Deadline: "red", Event: "teal", Workshop: "blue", Seminar: "amber" }[ev.event_type] || "gray";
                return (
                  <div key={ev.id} className="bg-primary rounded-xl p-3 border border-border">
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full bg-${variant}/10 text-${variant === "red" ? "red-400" : variant === "teal" ? "accent" : variant + "-400"}`}>
                        {ev.event_type}
                      </span>
                    </div>
                    <p className="text-light text-sm font-medium leading-snug">{ev.title}</p>
                    <p className="text-muted text-xs mt-1">
                      {new Date(ev.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      {ev.location && ` · ${ev.location}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <h3 className="font-heading font-semibold text-light mb-5">Quick Actions</h3>
        <div className="flex flex-wrap gap-3">
          {[
            { label: "Upload Resource", icon: Upload, path: "/portal/resources", color: "accent" },
            { label: "View Notices", icon: Bell, path: "/portal/notices", color: "red" },
            { label: "Research Group", icon: FlaskConical, path: "/portal/research-group", color: "blue" },
            { label: "People Directory", icon: Users, path: "/portal/people", color: "amber" },
          ].map(({ label, icon: Icon, path, color }) => (
            <Link
              key={path}
              to={path}
              className="flex items-center gap-2.5 bg-primary border border-border rounded-xl px-5 py-3 text-sm text-muted hover:text-light hover:border-accent/40 transition-all"
            >
              <Icon size={16} className={color === "accent" ? "text-accent" : `text-${color}-400`} />
              {label}
              <ArrowRight size={13} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
