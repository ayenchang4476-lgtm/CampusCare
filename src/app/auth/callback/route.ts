import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getPortalPathForRole,
  isAuthUserBanned,
  normalizeRoleName,
} from "@/lib/auth/roles";

function redirectRelative(pathWithQuery: string): NextResponse {
  // Use a relative Location so redirects always stay on the browser's current
  // origin (localhost or LAN IP) without trusting Host / X-Forwarded-Host headers.
  return new NextResponse(null, {
    status: 307,
    headers: {
      Location: pathWithQuery,
    },
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");

  const redirectToLogin = (errorCode: string) => {
    const params = new URLSearchParams({ error: errorCode });
    return redirectRelative(`/login?${params.toString()}`);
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

  if (isAuthUserBanned(data.user as { banned_until?: string | null })) {
    await supabase.auth.signOut().catch(() => undefined);
    return redirectToLogin("account_deactivated");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role_id")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut().catch(() => undefined);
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
    await supabase.auth.signOut().catch(() => undefined);
    return redirectToLogin("role_invalid");
  }

  return redirectRelative(getPortalPathForRole(roleName));
}
