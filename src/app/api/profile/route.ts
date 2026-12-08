import { NextResponse, type NextRequest } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-admin";
import {
  validateRequiredText,
  validateStaffProfileFields,
  validateStudentProfileFields,
} from "@/lib/auth/validation";

export async function PATCH(request: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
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

  const rawName = typeof body.userName === "string" ? body.userName : "";

  if (auth.roleName === "student") {
    const check = validateStudentProfileFields({
      fullName: rawName,
      studentNim:
        typeof body.studentNim === "string" ? body.studentNim : "",
      faculty: typeof body.faculty === "string" ? body.faculty : "",
      studyProgram:
        typeof body.studyProgram === "string" ? body.studyProgram : "",
    });
    if (!check.ok) {
      return NextResponse.json(
        { ok: false, error: check.error },
        { status: 400 }
      );
    }

    const { error } = await auth.supabase.rpc("update_my_profile", {
      p_full_name: check.values.fullName,
      p_student_nim: check.values.studentNim,
      p_faculty: check.values.faculty,
      p_study_program: check.values.studyProgram,
      p_staff_title: null,
      p_department: null,
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  }

  if (auth.roleName === "staff") {
    const check = validateStaffProfileFields({
      fullName: rawName,
      staffTitle:
        typeof body.staffTitle === "string" ? body.staffTitle : "",
      department:
        typeof body.department === "string" ? body.department : "",
    });
    if (!check.ok) {
      return NextResponse.json(
        { ok: false, error: check.error },
        { status: 400 }
      );
    }

    const { error } = await auth.supabase.rpc("update_my_profile", {
      p_full_name: check.values.fullName,
      p_student_nim: null,
      p_faculty: null,
      p_study_program: null,
      p_staff_title: check.values.staffTitle,
      p_department: check.values.department,
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  }

  // Admin profile update
  const nameCheck = validateRequiredText(rawName, "Full Name");
  if (!nameCheck.ok) {
    return NextResponse.json(
      { ok: false, error: nameCheck.error },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase.rpc("update_my_profile", {
    p_full_name: nameCheck.value,
    p_student_nim: null,
    p_faculty: null,
    p_study_program: null,
    p_staff_title: null,
    p_department: null,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
