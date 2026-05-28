// Section heading with optional subtitle and teal accent underline.
export function SectionHeader({ title, subtitle, align = "left", className = "" }) {
  const alignClass = {
    left: "text-left",
    center: "text-center items-center",
  }[align];

  return (
    <div className={`flex flex-col gap-3 mb-10 ${alignClass} ${className}`}>
      <div className={`flex items-center gap-3 ${align === "center" ? "justify-center" : ""}`}>
        <div className="w-1 h-8 bg-accent rounded-full flex-shrink-0" />
        <h2 className="text-3xl md:text-4xl font-heading font-bold text-light">{title}</h2>
      </div>
      {subtitle && (
        <p className={`text-muted text-base leading-relaxed max-w-2xl ${align === "center" ? "mx-auto" : ""}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default SectionHeader;
