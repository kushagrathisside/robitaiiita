// Displays user avatar using initials fallback with optional role-based ring.
const sizes = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-16 h-16 text-xl",
  xl: "w-24 h-24 text-3xl",
};

const roleRings = {
  "Research Group Lead": "ring-2 ring-accent",
  "President": "ring-2 ring-amber-400",
  "Moderator": "ring-2 ring-purple-400",
  "Management Committee": "ring-2 ring-blue-400",
  default: "",
};

function getInitials(name = "") {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function Avatar({ name = "", image = null, size = "md", role = null, className = "" }) {
  const ring = roleRings[role] || roleRings.default;

  if (image) {
    return (
      <img
        src={image}
        alt={name}
        className={`rounded-full object-cover ${sizes[size]} ${ring} ${className}`}
      />
    );
  }

  return (
    <div
      className={`
        rounded-full bg-accent/20 border border-accent/40 text-accent
        flex items-center justify-center font-semibold font-heading
        ${sizes[size]} ${ring} ${className}
      `}
    >
      {getInitials(name)}
    </div>
  );
}

export default Avatar;
