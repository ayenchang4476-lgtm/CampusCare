import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPortalPathForRole, normalizeRoleName } from "@/lib/auth/roles";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");

  const redirectToLogin = (errorCode: string) => {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("error", errorCode);
    return NextResponse.redirect(loginUrl);
  };

  if (oauthError) {
    return redirectToLogin(
      oauthError === "access_denied" ? "oauth_cancelled" : "oauth_failed"
    );
  }

  if (!code) {
    return redirectToLogin("oauth_failed");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return redirectToLogin("supabase_not_configured");
  }

  const { data, error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError || !data.user) {
    return redirectToLogin("oauth_failed");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role_id")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return redirectToLogin("profile_missing");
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
    return redirectToLogin("role_invalid");
  }

  return NextResponse.redirect(new URL(getPortalPathForRole(roleName), origin));
}
