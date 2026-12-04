import type { SupabaseClient, User as SupabaseAuthUser } from "@supabase/supabase-js";
import { normalizeRoleName } from "./roles";
import type { AuthenticatedProfile } from "@/types/campuscare";

export type { AuthenticatedProfile };

export type ProfileLookupResult =
  | { ok: true; user: AuthenticatedProfile }
  | {
      ok: false;
      errorCode: "profile_missing" | "role_invalid" | "fetch_error";
      error: string;
    };

export async function fetchAuthenticatedProfile(
  supabase: SupabaseClient,
  authUser: SupabaseAuthUser
): Promise<ProfileLookupResult> {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "id, full_name, role_id, created_at, student_nim, faculty, study_program, staff_title, department"
    )
    .eq("id", authUser.id)
    .maybeSingle();

  if (profileError) {
    return {
      ok: false,
      errorCode: "fetch_error",
      error: "Unable to load your account profile. Please try again.",
    };
  }

  if (!profile) {
    return {
      ok: false,
      errorCode: "profile_missing",
      error:
        "Your account profile was not found. Please contact CampusCare support.",
    };
  }

  const { data: roleRow, error: roleError } = await supabase
    .from("roles")
    .select("id, role_name")
    .eq("id", profile.role_id)
    .maybeSingle();

  if (roleError) {
    return {
      ok: false,
      errorCode: "fetch_error",
      error: "Unable to verify your account role. Please try again.",
    };
  }

  const roleName = normalizeRoleName(roleRow?.role_name, profile.role_id);
  if (!roleName) {
    return {
      ok: false,
      errorCode: "role_invalid",
      error:
        "Your account role is invalid or unassigned. Please contact CampusCare support.",
    };
  }

  const fallbackName =
    typeof authUser.user_metadata?.full_name === "string"
      ? authUser.user_metadata.full_name.trim()
      : "";
  const email = authUser.email ?? "";
  const resolvedName =
    (typeof profile.full_name === "string" && profile.full_name.trim()) ||
    fallbackName ||
    email.split("@")[0] ||
    "CampusCare User";

  return {
    ok: true,
    user: {
      id: String(profile.id),
      userName: resolvedName,
      userEmail: email,
      roleID: Number(profile.role_id),
      roleName,
      studentNim:
        typeof profile.student_nim === "string" ? profile.student_nim : null,
      faculty: typeof profile.faculty === "string" ? profile.faculty : null,
      studyProgram:
        typeof profile.study_program === "string"
          ? profile.study_program
          : null,
      staffTitle:
        typeof profile.staff_title === "string" ? profile.staff_title : null,
      department:
        typeof profile.department === "string" ? profile.department : null,
      createdAt:
        typeof profile.created_at === "string"
          ? profile.created_at
          : new Date().toISOString(),
    },
  };
}
