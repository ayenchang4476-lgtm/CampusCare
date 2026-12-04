import type { UserRoleName } from "@/lib/auth/roles";

export type DbComplaintStatus =
  | "pending"
  | "in_progress"
  | "resolved"
  | "rejected";

export type ComplaintStatus = DbComplaintStatus;

export type DbEvidenceType = "complaint" | "resolution";

export interface RoleRecord {
  id: number;
  role_name: string;
}

export interface ProfileRecord {
  id: string;
  full_name: string | null;
  role_id: number;
  created_at: string;
  student_nim: string | null;
  faculty: string | null;
  study_program: string | null;
  staff_title: string | null;
  department: string | null;
}

export interface AuthenticatedProfile {
  id: string;
  userName: string;
  userEmail: string;
  roleID: number;
  roleName: UserRoleName;
  studentNim: string | null;
  staffTitle: string | null;
  department: string | null;
  faculty: string | null;
  studyProgram: string | null;
  createdAt: string;
}

export interface StaffAccountOption {
  id: string;
  fullName: string;
  staffTitle: string | null;
  department: string | null;
}

export interface ComplaintCategory {
  category_id: number;
  category_name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ComplaintLocation {
  location_id: number;
  location_name: string;
  location_description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ComplaintUpdate {
  update_id: number;
  complaint_id: number;
  updated_by: string | null;
  old_status: string | null;
  new_status: string | null;
  progress_note: string | null;
  created_at: string;
  updatedByName?: string | null;
}

export interface Evidence {
  evidenceID: number;
  complaintID: number;
  evidenceName: string;
  filePath: string;
  signedUrl: string | null;
  uploadedBy: string;
  evidenceType: DbEvidenceType;
  evidenceDate: string;
  isPdf: boolean;
}

export interface Feedback {
  feedbackID: number;
  complaintID: number;
  feedbackRating: number;
  feedbackComment: string | null;
  feedbackDate: string;
}

export interface Complaint {
  complaintID: number;
  studentID: string;
  staffID: string | null;
  adminID: string | null;
  categoryID: number | null;
  locationID: number | null;
  complaintCategory: string;
  complaintLocation: string;
  complaintTitle: string;
  complaintDescription: string;
  complaintStatus: DbComplaintStatus;
  complaintDate: string;
  resolvedDate: string | null;
  evidences: Evidence[];
  updates: ComplaintUpdate[];
  feedback: Feedback | null;
  staffName: string | null;
  staffDepartment: string | null;
  studentName: string;
  studentNim: string | null;
}

export const COMPLAINT_STATUS_OPTIONS: DbComplaintStatus[] = [
  "pending",
  "in_progress",
  "resolved",
  "rejected",
];

export const COMPLAINT_STATUS_LABELS: Record<DbComplaintStatus, string> = {
  pending: "Pending",
  in_progress: "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

export function normalizeComplaintStatus(
  status?: string | null
): DbComplaintStatus {
  const s = status?.trim().toLowerCase();
  if (s === "in_progress") return "in_progress";
  if (s === "resolved") return "resolved";
  if (s === "rejected") return "rejected";
  return "pending";
}

export function getStatusLabel(status: DbComplaintStatus): string {
  return COMPLAINT_STATUS_LABELS[status] ?? "Pending";
}
