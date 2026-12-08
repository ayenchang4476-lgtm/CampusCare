import type { AuthenticatedProfile } from "@/types/campuscare";

export const PASSWORD_MIN_LENGTH = 8;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIM_REGEX = /^[A-Za-z0-9._-]{4,30}$/;

export interface PasswordChecklist {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  isValid: boolean;
}

export function getPasswordChecklist(password: string): PasswordChecklist {
  const minLength = password.length >= PASSWORD_MIN_LENGTH;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password);
  return {
    minLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecial,
    isValid:
      minLength && hasUppercase && hasLowercase && hasNumber && hasSpecial,
  };
}

export function validateStrongPassword(
  password: string
): { ok: true } | { ok: false; error: string } {
  const c = getPasswordChecklist(password);
  if (c.isValid) return { ok: true };

  const missing: string[] = [];
  if (!c.minLength) missing.push(`at least ${PASSWORD_MIN_LENGTH} characters`);
  if (!c.hasUppercase) missing.push("an uppercase letter");
  if (!c.hasLowercase) missing.push("a lowercase letter");
  if (!c.hasNumber) missing.push("a number");
  if (!c.hasSpecial) missing.push("a special character");

  return {
    ok: false,
    error: `Password must contain ${missing.join(", ")}.`,
  };
}

export function validateEmailAddress(
  email: string | null | undefined
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = (email ?? "").trim().toLowerCase();
  if (!trimmed || !EMAIL_REGEX.test(trimmed)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  return { ok: true, value: trimmed };
}

export function validateRequiredText(
  value: string | null | undefined,
  label: string,
  minLength = 2
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = (value ?? "").trim();
  if (!trimmed) {
    return { ok: false, error: `${label} is required.` };
  }
  if (trimmed.length < minLength) {
    return {
      ok: false,
      error: `${label} must be at least ${minLength} characters.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateStudentNim(
  nim: string | null | undefined
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = (nim ?? "").trim();
  if (!trimmed) {
    return { ok: false, error: "Student ID (NIM) is required." };
  }
  if (!NIM_REGEX.test(trimmed)) {
    return {
      ok: false,
      error:
        "Student ID (NIM) must be 4–30 characters using letters, numbers, dots, or hyphens only.",
    };
  }
  return { ok: true, value: trimmed };
}

export function validateStudentProfileFields(input: {
  fullName?: string | null;
  studentNim?: string | null;
  faculty?: string | null;
  studyProgram?: string | null;
}):
  | {
      ok: true;
      values: {
        fullName: string;
        studentNim: string;
        faculty: string;
        studyProgram: string;
      };
    }
  | { ok: false; error: string } {
  const nameRes = validateRequiredText(input.fullName, "Full Name");
  if (!nameRes.ok) return nameRes;

  const nimRes = validateStudentNim(input.studentNim);
  if (!nimRes.ok) return nimRes;

  const facultyRes = validateRequiredText(input.faculty, "Faculty");
  if (!facultyRes.ok) return facultyRes;

  const programRes = validateRequiredText(input.studyProgram, "Study Program");
  if (!programRes.ok) return programRes;

  return {
    ok: true,
    values: {
      fullName: nameRes.value,
      studentNim: nimRes.value,
      faculty: facultyRes.value,
      studyProgram: programRes.value,
    },
  };
}

export function validateStaffProfileFields(input: {
  fullName?: string | null;
  staffTitle?: string | null;
  department?: string | null;
}):
  | {
      ok: true;
      values: {
        fullName: string;
        staffTitle: string;
        department: string;
      };
    }
  | { ok: false; error: string } {
  const nameRes = validateRequiredText(input.fullName, "Full Name");
  if (!nameRes.ok) return nameRes;

  const titleRes = validateRequiredText(input.staffTitle, "Staff Title");
  if (!titleRes.ok) return titleRes;

  const deptRes = validateRequiredText(input.department, "Department");
  if (!deptRes.ok) return deptRes;

  return {
    ok: true,
    values: {
      fullName: nameRes.value,
      staffTitle: titleRes.value,
      department: deptRes.value,
    },
  };
}

export function getMissingStudentProfileFields(
  profile: Pick<
    AuthenticatedProfile,
    "userName" | "studentNim" | "faculty" | "studyProgram"
  >
): string[] {
  const missing: string[] = [];
  if (!profile.userName?.trim()) missing.push("Full Name");
  if (!profile.studentNim?.trim()) missing.push("Student ID (NIM)");
  if (!profile.faculty?.trim()) missing.push("Faculty");
  if (!profile.studyProgram?.trim()) missing.push("Study Program");
  return missing;
}

export function isStudentProfileComplete(
  profile: Pick<
    AuthenticatedProfile,
    "roleName" | "userName" | "studentNim" | "faculty" | "studyProgram"
  >
): boolean {
  if (profile.roleName !== "student") return true;
  return getMissingStudentProfileFields(profile).length === 0;
}
