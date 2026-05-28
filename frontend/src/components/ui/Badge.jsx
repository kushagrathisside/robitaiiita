// Color-coded badge/pill for statuses, categories, and labels.
const variants = {
  teal: "bg-accent/15 text-accent border border-accent/30",
  gray: "bg-white/10 text-muted border border-white/10",
  red: "bg-red-500/15 text-red-400 border border-red-500/30",
  amber: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  blue: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
  green: "bg-green-500/15 text-green-400 border border-green-500/30",
};

export function Badge({ variant = "gray", children, className = "" }) {
  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
        ${variants[variant]} ${className}
      `}
    >
      {children}
    </span>
  );
}

export default Badge;
