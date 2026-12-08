import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isSupabaseConfigured,
  supabaseAnonKey,
  supabaseUrl,
} from "@/lib/supabase/config";
import {
  getPortalPathForRole,
  isAuthUserBanned,
  normalizeRoleName,
} from "@/lib/auth/roles";

const PROTECTED_PREFIXES = ["/student", "/staff", "/admin"] as const;

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (!isSupabaseConfigured) {
    if (isProtectedPath(pathname) || pathname === "/") {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "?error=supabase_not_configured";
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const redirectTo = (targetPath: string, query?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = targetPath;
    url.search = "";
    if (query) {
      Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, v));
    }
    const redirectResponse = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  };

  if (!user) {
    if (isProtectedPath(pathname) || pathname === "/") {
      return redirectTo("/login");
    }
    return supabaseResponse;
  }

  if (isAuthUserBanned(user as { banned_until?: string | null })) {
    await supabase.auth.signOut().catch(() => undefined);
    if (
      pathname.startsWith("/login") &&
      searchParams.get("error") === "account_deactivated"
    ) {
      return supabaseResponse;
    }
    return redirectTo("/login", { error: "account_deactivated" });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    if (pathname.startsWith("/login") && searchParams.get("error")) {
      return supabaseResponse;
    }
    return redirectTo("/login", { error: "profile_missing" });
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
    if (pathname.startsWith("/login") && searchParams.get("error")) {
      return supabaseResponse;
    }
    return redirectTo("/login", { error: "role_invalid" });
  }

  const expectedPortal = getPortalPathForRole(roleName);

  if (pathname === "/" || pathname === "/login") {
    return redirectTo(expectedPortal);
  }

  const canAdminPreview =
    roleName === "admin" &&
    (pathname === "/student" ||
      pathname.startsWith("/student/") ||
      pathname === "/staff" ||
      pathname.startsWith("/staff/"));

  if (
    isProtectedPath(pathname) &&
    pathname !== expectedPortal &&
    !pathname.startsWith(`${expectedPortal}/`) &&
    !canAdminPreview
  ) {
    return redirectTo(expectedPortal);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/", "/login", "/student/:path*", "/staff/:path*", "/admin/:path*"],
};
