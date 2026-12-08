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
} from "@/lib/auth/validation";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id: staffId } = await context.params;
  if (!UUID_REGEX.test(staffId)) {
    return NextResponse.json(
      { ok: false, error: "Invalid Staff account ID." },
      { status: 400 }
    );
  }

  if (staffId === auth.userId) {
    return NextResponse.json(
      { ok: false, error: "Administrators cannot modify their own account here." },
      { status: 400 }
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

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { ok: false, error: "Unable to initialize Supabase Admin client." },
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

  // Strictly verify target account has the Staff role (never allow touching Admin or Student accounts).
  const { data: targetProfile, error: targetError } = await adminClient
    .from("profiles")
    .select("id, role_id, full_name, staff_title, department, created_at")
    .eq("id", staffId)
    .maybeSingle();

  if (targetError || !targetProfile) {
    return NextResponse.json(
      { ok: false, error: "Staff profile not found." },
      { status: 404 }
    );
  }

  if (Number(targetProfile.role_id) !== roleRes.roleId) {
    return NextResponse.json(
      {
        ok: false,
        error: "Target account is not a Staff account and cannot be managed here.",
      },
      { status: 403 }
    );
  }

  const action =
    typeof body.action === "string" ? body.action.trim().toLowerCase() : "update";

  // Deactivate or reactivate via Supabase Auth ban (preserves DB rows & complaint foreign keys without deleting users).
  if (action === "deactivate" || action === "reactivate") {
    const banDuration = action === "deactivate" ? "876000h" : "none";
    const { data: updatedAuth, error: banError } =
      await adminClient.auth.admin.updateUserById(staffId, {
        ban_duration: banDuration,
      });

    if (banError || !updatedAuth.user) {
      return NextResponse.json(
        {
          ok: false,
          error:
            banError?.message ||
            `Unable to ${action} Staff account.`,
        },
        { status: 500 }
      );
    }

    const bannedUntil =
      (updatedAuth.user as { banned_until?: string }).banned_until ?? null;

    return NextResponse.json({
      ok: true,
      staff: {
        id: staffId,
        isActive: action === "reactivate",
        bannedUntil,
      },
    });
  }

  // Edit Staff profile information (never changes role_id).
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

  const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
  let nextEmail: string | undefined;
  if (rawEmail) {
    const emailCheck = validateEmailAddress(rawEmail);
    if (!emailCheck.ok) {
      return NextResponse.json(
        { ok: false, error: emailCheck.error },
        { status: 400 }
      );
    }
    nextEmail = emailCheck.value;
  }

  const { data: currentAuthRes, error: currentAuthErr } =
    await adminClient.auth.admin.getUserById(staffId);
  if (currentAuthErr || !currentAuthRes.user) {
    return NextResponse.json(
      { ok: false, error: "Unable to load Staff authentication account." },
      { status: 404 }
    );
  }

  const currentEmail = (currentAuthRes.user.email ?? "").trim().toLowerCase();
  const emailChanged = Boolean(nextEmail && nextEmail !== currentEmail);

  const authUpdatePayload: {
    email?: string;
    email_confirm?: boolean;
    user_metadata: Record<string, unknown>;
  } = {
    user_metadata: {
      ...(currentAuthRes.user.user_metadata ?? {}),
      full_name: profileCheck.values.fullName,
    },
  };

  if (emailChanged && nextEmail) {
    authUpdatePayload.email = nextEmail;
    authUpdatePayload.email_confirm = true;
  }

  const { error: authUpdateErr } = await adminClient.auth.admin.updateUserById(
    staffId,
    authUpdatePayload
  );

  if (authUpdateErr) {
    const isDup =
      authUpdateErr.message.toLowerCase().includes("already") ||
      authUpdateErr.message.toLowerCase().includes("duplicate");
    return NextResponse.json(
      {
        ok: false,
        error: isDup
          ? "Another account with this email address already exists."
          : authUpdateErr.message,
      },
      { status: isDup ? 409 : 400 }
    );
  }

  const { data: updatedProfile, error: profUpdateErr } = await adminClient
    .from("profiles")
    .update({
      full_name: profileCheck.values.fullName,
      staff_title: profileCheck.values.staffTitle,
      department: profileCheck.values.department,
    })
    .eq("id", staffId)
    .eq("role_id", roleRes.roleId)
    .select("id, full_name, role_id, staff_title, department, created_at")
    .single();

  if (profUpdateErr || !updatedProfile) {
    return NextResponse.json(
      {
        ok: false,
        error: profUpdateErr?.message || "Unable to update Staff profile.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    staff: {
      id: String(updatedProfile.id),
      fullName: String(updatedProfile.full_name),
      email: nextEmail ?? currentEmail,
      staffTitle: updatedProfile.staff_title,
      department: updatedProfile.department,
      roleId: Number(updatedProfile.role_id),
      createdAt: String(updatedProfile.created_at),
    },
  });
}
