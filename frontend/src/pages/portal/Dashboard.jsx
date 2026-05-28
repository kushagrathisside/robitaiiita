// Portal dashboard — metrics, activity feed, upcoming events, quick actions.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FlaskConical, BookOpen, Bell, Users, Upload, ArrowRight,
  FileText, Pin, Clock, Calendar, LayoutDashboard
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { portalResources } from "../../data/portalResources";
import { notices } from "../../data/notices";
import { researchGroups } from "../../data/researchGroups";
import DashboardCard from "../../components/portal/DashboardCard";
import Badge from "../../components/ui/Badge";
import { SkeletonCard } from "../../components/ui/Skeleton";

const upcomingEvents = [
  { id: 1, title: "Monthly Progress Update Due", date: "Feb 5, 2025", type: "Deadline" },
  { id: 2, title: "Annual Research Showcase", date: "Mar 15, 2025", type: "Event" },
  { id: 3, title: "ROS 2 Workshop — Session 2", date: "Feb 20, 2025", type: "Workshop" },
];

const activityFeed = [
  { id: 1, icon: Upload, text: "New resource uploaded in HRI group", time: "2 hours ago" },
  { id: 2, icon: Pin, text: "Notice posted by Moderator: Monthly update due", time: "1 day ago" },
  { id: 3, icon: Clock, text: "Monthly update deadline in 8 days", time: "system" },
  { id: 4, icon: FileText, text: "Thesis template updated by Documentation Lead", time: "3 days ago" },
  { id: 5, icon: Users, text: "2 new members joined MLR research group", time: "5 days ago" },
];

const eventTypeVariant = { Deadline: "red", Event: "teal", Workshop: "blue" };

export function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(t);
  }, []);

  const myGroup = researchGroups.find((g) => g.id === user?.researchGroupId);
  const unreadCount = notices.filter((n) => !n.read).length;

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
          value={myGroup?.shortName || "—"}
          subtitle={myGroup?.name}
          icon={FlaskConical}
          color="accent"
        />
        <DashboardCard
          title="Resources Available"
          value={portalResources.length}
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
          value={myGroup?.memberCount || "—"}
          subtitle="Active researchers"
          icon={Users}
          color="amber"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Activity Feed */}
        <div className="lg:col-span-2 bg-surface border border-border rounded-xl p-6">
          <h3 className="font-heading font-semibold text-light mb-5">Recent Activity</h3>
          <div className="space-y-4">
            {activityFeed.map(({ id, icon: Icon, text, time }) => (
              <div key={id} className="flex items-start gap-4">
                <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon size={14} className="text-accent" />
                </div>
                <div className="flex-1">
                  <p className="text-light text-sm">{text}</p>
                  <p className="text-muted text-xs mt-0.5">{time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-surface border border-border rounded-xl p-6">
          <h3 className="font-heading font-semibold text-light mb-5 flex items-center gap-2">
            <Calendar size={16} className="text-accent" /> Upcoming
          </h3>
          <div className="space-y-3">
            {upcomingEvents.map((ev) => (
              <div key={ev.id} className="bg-primary rounded-xl p-4 border border-border">
                <div className="flex items-center justify-between mb-1.5">
                  <Badge variant={eventTypeVariant[ev.type] || "gray"}>{ev.type}</Badge>
                </div>
                <p className="text-light text-sm font-medium leading-snug">{ev.title}</p>
                <p className="text-muted text-xs mt-1">{ev.date}</p>
              </div>
            ))}
          </div>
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
              <Icon size={16} className={`text-${color === "accent" ? "accent" : color + "-400"}`} />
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
