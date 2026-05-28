// Generic card container with optional hover teal border and glow effects.
export function Card({ children, className = "", hover = false, glow = false }) {
  return (
    <div
      className={`
        bg-surface border border-border rounded-xl p-6
        ${hover ? "transition-all duration-200 hover:border-accent/50 cursor-pointer" : ""}
        ${glow ? "shadow-teal-glow" : ""}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

export default Card;
