// Metric card for portal dashboard with icon, label, and value.
export function DashboardCard({ title, value, subtitle, icon: Icon, color = "accent" }) {
  const colorMap = {
    accent: "bg-accent/10 text-accent",
    blue: "bg-blue-500/10 text-blue-400",
    amber: "bg-amber-500/10 text-amber-400",
    red: "bg-red-500/10 text-red-400",
  };

  return (
    <div className="bg-surface border border-border rounded-xl p-5 flex items-start gap-4 hover:border-accent/30 transition-colors">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${colorMap[color]}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-muted text-sm">{title}</p>
        <p className="text-light text-2xl font-heading font-bold mt-0.5">{value}</p>
        {subtitle && <p className="text-muted text-xs mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}

export default DashboardCard;
