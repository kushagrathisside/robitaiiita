import { useAuth } from "../context/AuthContext";

// Mirrors backend ROLE_PERMISSIONS in rbac.py — keep in sync when roles change.
const ROLE_PERMISSIONS = {
  Student: [
    "notice:read",
  ],
  "Research Group Lead": [
    "notice:read",
    "resource:upload",
    "resource:delete:own",
    "group:update:own",
    "member:invite:own",
  ],
  "Management Committee": [
    "notice:read",
    "notice:create",
    "notice:update:own",
    "news:create",
    "news:update:own",
    "resource:upload",
    "resource:delete:own",
  ],
  Moderator: [
    "notice:read",
    "notice:create",
    "notice:update",
    "notice:delete",
    "news:create",
    "news:update",
    "news:delete",
    "resource:upload",
    "resource:delete",
    "group:update",
  ],
  President: [
    "notice:read",
    "notice:create",
    "notice:update",
    "notice:delete",
    "news:create",
    "news:update",
    "news:delete",
    "resource:upload",
    "resource:delete",
    "group:update",
    "member:invite",
    "member:remove",
    "member:promote",
  ],
  Admin: ["*"],
};

/**
 * Returns true if the current user has the given permission string.
 * Pass the base permission (e.g. "notice:create") — the hook checks both
 * the exact match and the scoped variant (e.g. "notice:update:own").
 */
export function usePermission(perm) {
  const { user } = useAuth();
  if (!user) return false;
  const perms = ROLE_PERMISSIONS[user.role] ?? [];
  if (perms.includes("*")) return true;
  // exact match or own-scoped variant satisfies the base permission check
  return perms.includes(perm) || perms.includes(`${perm}:own`);
}

/** Returns true if user is Admin. */
export function useIsAdmin() {
  const { user } = useAuth();
  return user?.role === "Admin";
}

/** Returns true if user is RG Lead for the given group ID. */
export function useIsGroupLead(groupId) {
  const { user } = useAuth();
  return user?.role === "Research Group Lead" && user?.research_group_id === groupId;
}
