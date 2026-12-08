import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./config";

function getServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error(
      "Supabase Admin client must only be used in a server-side environment."
    );
  }
  const raw = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    return raw.slice(1, -1).trim();
  }
  return raw;
}

export function isSupabaseAdminConfigured(): boolean {
  if (typeof window !== "undefined") return false;
  const serviceKey = getServiceRoleKey();
  return (
    Boolean(supabaseUrl) &&
    Boolean(serviceKey) &&
    !supabaseUrl.includes("your-project-id") &&
    !serviceKey.includes("your-service-role-key")
  );
}

/**
 * Creates a server-only Supabase Admin client using SUPABASE_SERVICE_ROLE_KEY.
 * NEVER import this module from client components.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error(
      "Supabase Admin client cannot be initialized in the browser."
    );
  }

  const serviceRoleKey = getServiceRoleKey();
  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Dynamically resolves a role's primary key ID from `public.roles`
 * so server routes never hardcode role IDs.
 */
export async function lookupRoleIdByName(
  client: SupabaseClient,
  targetRoleName: "student" | "staff" | "admin"
): Promise<{ ok: true; roleId: number } | { ok: false; error: string }> {
  const { data: roles, error } = await client
    .from("roles")
    .select("id, role_name");

  if (error || !roles) {
    return {
      ok: false,
      error: error?.message || "Unable to query roles table.",
    };
  }

  const matched = roles.find(
    (r) => String(r.role_name ?? "").trim().toLowerCase() === targetRoleName
  );

  if (!matched) {
    return {
      ok: false,
      error: `Role '${targetRoleName}' was not found in the roles table.`,
    };
  }

  return { ok: true, roleId: Number(matched.id) };
}
