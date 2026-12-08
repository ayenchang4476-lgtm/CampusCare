export type UserRoleName = "student" | "staff" | "admin";

export const ROLE_PORTAL_PATHS: Record<UserRoleName, string> = {
  student: "/student",
  staff: "/staff",
  admin: "/admin",
};

export function normalizeRoleName(
  roleName?: string | null,
  roleId?: number | null
): UserRoleName | null {
  const normalized = roleName?.trim().toLowerCase();
  if (
    normalized === "student" ||
    normalized === "staff" ||
    normalized === "admin"
  ) {
    return normalized;
  }
  if (roleId === 1) return "student";
  if (roleId === 2) return "staff";
  if (roleId === 3) return "admin";
  return null;
}

export function getPortalPathForRole(roleName: UserRoleName): string {
  return ROLE_PORTAL_PATHS[roleName];
}

/**
 * Returns true when a Supabase Auth user object has an active ban (`banned_until` in the future).
 */
export function isAuthUserBanned(
  user: { banned_until?: string | null } | null | undefined
): boolean {
  const bannedUntil = user?.banned_until;
  if (!bannedUntil) return false;
  const bannedMs = new Date(bannedUntil).getTime();
  if (Number.isNaN(bannedMs)) return false;
  return bannedMs > Date.now();
}
