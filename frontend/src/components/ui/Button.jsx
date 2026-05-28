// Reusable button component with multiple variants, sizes, and loading state.
import { Loader2 } from "lucide-react";

const variants = {
  primary: "bg-accent text-primary font-semibold hover:bg-accent/90 shadow-teal-glow hover:shadow-teal-glow-lg",
  outline: "border border-accent text-accent hover:bg-accent/10",
  ghost: "text-light hover:bg-white/10",
  danger: "bg-red-600 text-white hover:bg-red-500",
};

const sizes = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  icon: Icon,
  onClick,
  children,
  disabled = false,
  loading = false,
  className = "",
  type = "button",
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2 rounded-lg font-medium
        transition-all duration-200 cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]} ${sizes[size]} ${className}
      `}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : (
        Icon && <Icon size={16} />
      )}
      {children}
    </button>
  );
}

export default Button;
