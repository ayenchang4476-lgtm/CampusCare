import { NextResponse, type NextRequest } from "next/server";
import { requireAdminUser } from "@/lib/auth/require-admin";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
  lookupRoleIdByName,
} from "@/lib/supabase/admin";
import {
  validateEmailAddress,
  validateStaffProfileFields,
  validateStrongPassword,
} from "@/lib/auth/validation";

export interface ManagedStaffMember {
  id: string;
  fullName: string;
  email: string;
  staffTitle: string | null;
  department: string | null;
  roleId: number;
  createdAt: string;
  isActive: boolean;
  bannedUntil: string | null;
  lastSignInAt: string | null;
}

function isUserActive(bannedUntil?: string | null): boolean {
  if (!bannedUntil) return true;
  const bannedMs = new Date(bannedUntil).getTime();
  if (Number.isNaN(bannedMs)) return true;
  return bannedMs <= Date.now();
}

async function listAllAuthUsers(
  adminClient: NonNullable<ReturnType<typeof createSupabaseAdminClient>>
) {
  const users: Array<{
    id: string;
    email?: string;
    banned_until?: string;
    last_sign_in_at?: string;
  }> = [];

  let page = 1;
  const perPage = 200;

  while (page <= 20) {
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) {
      return { ok: false as const, error: error.message };
    }
    const batch = data?.users ?? [];
    for (const u of batch) {
      users.push({
        id: u.id,
        email: u.email,
        banned_until: (u as { banned_until?: string }).banned_until,
        last_sign_in_at: u.last_sign_in_at,
      });
    }
    if (batch.length < perPage) break;
    page += 1;
  }

  return { ok: true as const, users };
}

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        adminApiConfigured: false,
        error:
          "Server-side Staff account management requires SUPABASE_SERVICE_ROLE_KEY to be configured on the server.",
      },
      { status: 503 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        ok: false,
        adminApiConfigured: false,
        error: "Unable to initialize Supabase Admin client.",
      },
      { status: 503 }
    );
  }

  const roleRes = await lookupRoleIdByName(adminClient, "staff");
  if (!roleRes.ok) {
    return NextResponse.json(
      { ok: false, error: roleRes.error },
      { status: 500 }
    );
  }

  const [profilesRes, authUsersRes] = await Promise.all([
    adminClient
      .from("profiles")
      .select("id, full_name, role_id, staff_title, department, created_at")
      .eq("role_id", roleRes.roleId)
      .order("full_name", { ascending: true }),
    listAllAuthUsers(adminClient),
  ]);

  if (profilesRes.error) {
    return NextResponse.json(
      { ok: false, error: profilesRes.error.message },
      { status: 500 }
    );
  }

  if (!authUsersRes.ok) {
    return NextResponse.json(
      { ok: false, error: authUsersRes.error },
      { status: 500 }
    );
  }

  const authMap = new Map(authUsersRes.users.map((u) => [u.id, u]));

  const staff: ManagedStaffMember[] = (profilesRes.data ?? []).map((p) => {
    const authUser = authMap.get(p.id);
    const bannedUntil = authUser?.banned_until ?? null;
    return {
      id: String(p.id),
      fullName: String(p.full_name ?? "").trim() || "Staff Member",
      email: authUser?.email ?? "",
      staffTitle: typeof p.staff_title === "string" ? p.staff_title : null,
      department: typeof p.department === "string" ? p.department : null,
      roleId: Number(p.role_id),
      createdAt: String(p.created_at ?? ""),
      isActive: isUserActive(bannedUntil),
      bannedUntil,
      lastSignInAt: authUser?.last_sign_in_at ?? null,
    };
  });

  return NextResponse.json({
    ok: true,
    adminApiConfigured: true,
    staffRoleId: roleRes.roleId,
    staff,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        adminApiConfigured: false,
        error:
          "Server-side Staff account management requires SUPABASE_SERVICE_ROLE_KEY to be configured on the server.",
      },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const profileCheck = validateStaffProfileFields({
    fullName: typeof body.fullName === "string" ? body.fullName : "",
    staffTitle: typeof body.staffTitle === "string" ? body.staffTitle : "",
    department: typeof body.department === "string" ? body.department : "",
  });
  if (!profileCheck.ok) {
    return NextResponse.json(
      { ok: false, error: profileCheck.error },
      { status: 400 }
    );
  }

  const emailCheck = validateEmailAddress(
    typeof body.email === "string" ? body.email : ""
  );
  if (!emailCheck.ok) {
    return NextResponse.json(
      { ok: false, error: emailCheck.error },
      { status: 400 }
    );
  }

  const password = typeof body.password === "string" ? body.password : "";
  const passwordCheck = validateStrongPassword(password);
  if (!passwordCheck.ok) {
    return NextResponse.json(
      { ok: false, error: passwordCheck.error },
      { status: 400 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { ok: false, error: "Unable to initialize Supabase Admin client." },
      { status: 503 }
    );
  }

  // Always resolve the Staff role dynamically from `public.roles` (never trust client role input).
  const roleRes = await lookupRoleIdByName(adminClient, "staff");
  if (!roleRes.ok) {
    return NextResponse.json(
      { ok: false, error: roleRes.error },
      { status: 500 }
    );
  }

  // Explicit duplicate email check before creating an auth account.
  const existingUsersRes = await listAllAuthUsers(adminClient);
  if (!existingUsersRes.ok) {
    return NextResponse.json(
      { ok: false, error: existingUsersRes.error },
      { status: 500 }
    );
  }

  const duplicate = existingUsersRes.users.some(
    (u) => (u.email ?? "").trim().toLowerCase() === emailCheck.value
  );
  if (duplicate) {
    return NextResponse.json(
      {
        ok: false,
        error: "An account with this email address already exists.",
      },
      { status: 409 }
    );
  }

  const { fullName, staffTitle, department } = profileCheck.values;

  // Create confirmed Auth account using Admin API (does not depend on unverified SMTP invites).
  const { data: created, error: createError } =
    await adminClient.auth.admin.createUser({
      email: emailCheck.value,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
      },
    });

  if (createError || !created.user) {
    const msg = createError?.message || "Unable to create Staff auth account.";
    const isDup =
      msg.toLowerCase().includes("already") ||
      msg.toLowerCase().includes("duplicate");
    return NextResponse.json(
      {
        ok: false,
        error: isDup
          ? "An account with this email address already exists."
          : msg,
      },
      { status: isDup ? 409 : 400 }
    );
  }

  const newUserId = created.user.id;

  // `on_auth_user_created` inserts a default Student profile row.
  // Upgrade that new row to the verified Staff role and populate staff metadata.
  const { data: updatedProfile, error: updateError } = await adminClient
    .from("profiles")
    .update({
      full_name: fullName,
      role_id: roleRes.roleId,
      staff_title: staffTitle,
      department,
      student_nim: null,
      faculty: null,
      study_program: null,
    })
    .eq("id", newUserId)
    .select("id, full_name, role_id, staff_title, department, created_at")
    .maybeSingle();

  if (updateError || !updatedProfile) {
    // Attempt upsert fallback in case trigger did not create a profile row yet.
    const { data: upsertedProfile, error: upsertError } = await adminClient
      .from("profiles")
      .upsert(
        {
          id: newUserId,
          full_name: fullName,
          role_id: roleRes.roleId,
          staff_title: staffTitle,
          department,
          student_nim: null,
          faculty: null,
          study_program: null,
        },
        { onConflict: "id" }
      )
      .select("id, full_name, role_id, staff_title, department, created_at")
      .single();

    if (upsertError || !upsertedProfile) {
      // Clean up ONLY the brand-new failed user to avoid leaving a misroled account.
      await adminClient.auth.admin.deleteUser(newUserId);
      return NextResponse.json(
        {
          ok: false,
          error:
            upsertError?.message ||
            updateError?.message ||
            "Staff auth account could not be assigned the Staff profile role.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        staff: {
          id: String(upsertedProfile.id),
          fullName: String(upsertedProfile.full_name),
          email: emailCheck.value,
          staffTitle: upsertedProfile.staff_title,
          department: upsertedProfile.department,
          roleId: Number(upsertedProfile.role_id),
          createdAt: String(upsertedProfile.created_at),
          isActive: true,
          bannedUntil: null,
          lastSignInAt: null,
        } satisfies ManagedStaffMember,
      },
      { status: 201 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      staff: {
        id: String(updatedProfile.id),
        fullName: String(updatedProfile.full_name),
        email: emailCheck.value,
        staffTitle: updatedProfile.staff_title,
        department: updatedProfile.department,
        roleId: Number(updatedProfile.role_id),
        createdAt: String(updatedProfile.created_at),
        isActive: true,
        bannedUntil: null,
        lastSignInAt: null,
      } satisfies ManagedStaffMember,
    },
    { status: 201 }
  );
}
