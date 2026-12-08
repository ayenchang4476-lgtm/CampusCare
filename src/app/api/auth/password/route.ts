import { NextResponse, type NextRequest } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/require-admin";
import { validateStrongPassword } from "@/lib/auth/validation";

export async function POST(request: NextRequest) {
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

  const newPassword =
    typeof body.newPassword === "string" ? body.newPassword : "";
  const passwordCheck = validateStrongPassword(newPassword);
  if (!passwordCheck.ok) {
    return NextResponse.json(
      { ok: false, error: passwordCheck.error },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
