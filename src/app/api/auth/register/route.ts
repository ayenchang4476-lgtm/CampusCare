import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  validateEmailAddress,
  validateStrongPassword,
  validateStudentProfileFields,
} from "@/lib/auth/validation";
import { getPortalPathForRole, normalizeRoleName } from "@/lib/auth/roles";

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const profileCheck = validateStudentProfileFields({
    fullName: typeof body.userName === "string" ? body.userName : "",
    studentNim: typeof body.studentNim === "string" ? body.studentNim : "",
    faculty: typeof body.faculty === "string" ? body.faculty : "",
    studyProgram:
      typeof body.studyProgram === "string" ? body.studyProgram : "",
  });
  if (!profileCheck.ok) {
    return NextResponse.json(
      { ok: false, error: profileCheck.error },
      { status: 400 }
    );
  }

  const emailCheck = validateEmailAddress(
    typeof body.userEmail === "string" ? body.userEmail : ""
  );
  if (!emailCheck.ok) {
    return NextResponse.json(
      { ok: false, error: emailCheck.error },
      { status: 400 }
    );
  }

  const password =
    typeof body.userPassword === "string" ? body.userPassword : "";
  const passwordCheck = validateStrongPassword(password);
  if (!passwordCheck.ok) {
    return NextResponse.json(
      { ok: false, error: passwordCheck.error },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Supabase is not configured. Check your environment configuration.",
      },
      { status: 503 }
    );
  }

  const { fullName, studentNim, faculty, studyProgram } = profileCheck.values;
  const email = emailCheck.value;
  const emailRedirectTo = `${request.nextUrl.origin}/auth/callback`;

  // Public registration NEVER accepts or sets privileged roles.
  // The existing handle_new_user() trigger automatically assigns the Student role.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: {
        full_name: fullName,
        student_nim: studentNim,
        faculty,
        study_program: studyProgram,
      },
    },
  });

  if (error) {
    const isDuplicate =
      error.message.toLowerCase().includes("already registered") ||
      error.message.toLowerCase().includes("already exists");
    return NextResponse.json(
      {
        ok: false,
        error: isDuplicate
          ? "An account with this email already exists. Please sign in instead."
          : error.message,
      },
      { status: isDuplicate ? 409 : 400 }
    );
  }

  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "An account with this email already exists. Please sign in or check your inbox for confirmation.",
      },
      { status: 409 }
    );
  }

  if (!data.session) {
    return NextResponse.json({
      ok: true,
      requiresEmailConfirmation: true,
      message: `Account created for ${email}. Please check your email inbox and confirm your email address before signing in.`,
    });
  }

  // Session is active immediately (e.g., mailer_autoconfirm = true).
  // Persist all mandatory student profile fields via the existing approved RPC.
  const { error: rpcError } = await supabase.rpc("update_my_profile", {
    p_full_name: fullName,
    p_student_nim: studentNim,
    p_faculty: faculty,
    p_study_program: studyProgram,
    p_staff_title: null,
    p_department: null,
  });

  if (rpcError) {
    return NextResponse.json(
      {
        ok: false,
        error: `Account was created, but saving student profile details failed: ${rpcError.message}`,
      },
      { status: 500 }
    );
  }

  let redirectPath = "/student";
  if (data.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role_id")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profile) {
      const { data: roleRow } = await supabase
        .from("roles")
        .select("role_name")
        .eq("id", profile.role_id)
        .maybeSingle();
      const roleName = normalizeRoleName(roleRow?.role_name, profile.role_id);
      if (roleName) redirectPath = getPortalPathForRole(roleName);
    }
  }

  return NextResponse.json({
    ok: true,
    requiresEmailConfirmation: false,
    redirectPath,
  });
}
