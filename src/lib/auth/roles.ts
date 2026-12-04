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
