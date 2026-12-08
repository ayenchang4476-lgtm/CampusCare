import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isAuthUserBanned,
  normalizeRoleName,
  type UserRoleName,
} from "@/lib/auth/roles";

export type AuthenticatedRouteContext =
  | {
      ok: true;
      userId: string;
      email: string;
      roleId: number;
      roleName: UserRoleName;
      supabase: SupabaseClient;
    }
  | {
      ok: false;
      status: 401 | 403 | 503;
      error: string;
    };

export async function requireAuthenticatedUser(): Promise<AuthenticatedRouteContext> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      error: "Supabase is not configured on the server.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required. Please sign in again.",
    };
  }

  if (isAuthUserBanned(user as { banned_until?: string | null })) {
    await supabase.auth.signOut().catch(() => undefined);
    return {
      ok: false,
      status: 403,
      error:
        "This account has been deactivated. Please contact a CampusCare administrator.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      ok: false,
      status: 403,
      error: "Authenticated account profile not found.",
    };
  }

  const { data: roleRow, error: roleError } = await supabase
    .from("roles")
    .select("id, role_name")
    .eq("id", profile.role_id)
    .maybeSingle();

  const roleName = !roleError
    ? normalizeRoleName(roleRow?.role_name, profile.role_id)
    : null;

  if (!roleName) {
    return {
      ok: false,
      status: 403,
      error: "Authenticated account does not have a valid role.",
    };
  }

  return {
    ok: true,
    userId: user.id,
    email: user.email ?? "",
    roleId: Number(profile.role_id),
    roleName,
    supabase,
  };
}

export async function requireAdminUser(): Promise<AuthenticatedRouteContext> {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth;

  if (auth.roleName !== "admin") {
    return {
      ok: false,
      status: 403,
      error: "Administrator access is required for this action.",
    };
  }

  return auth;
}
