import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_BUCKET } from "./config";
import { normalizeRoleName } from "@/lib/auth/roles";
import {
  normalizeComplaintStatus,
  type AuthenticatedProfile,
  type Complaint,
  type ComplaintCategory,
  type ComplaintLocation,
  type ComplaintUpdate,
  type DbComplaintStatus,
  type DbEvidenceType,
  type Evidence,
  type Feedback,
  type ProfileRecord,
  type RoleRecord,
  type StaffAccountOption,
} from "@/types/campuscare";

export const MAX_EVIDENCE_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_EVIDENCE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export function validateEvidenceFile(
  file: File
): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_EVIDENCE_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: "Unsupported file format. Only JPEG, PNG, WEBP, and PDF are allowed.",
    };
  }
  if (file.size > MAX_EVIDENCE_SIZE_BYTES) {
    return {
      ok: false,
      error: "File is too large. Maximum allowed size is 10 MB.",
    };
  }
  return { ok: true };
}

function sanitizeStorageFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() || "evidence";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${Date.now()}_${cleaned}`;
}

export function buildEvidenceStoragePath(
  userId: string,
  complaintId: number,
  fileName: string
): string {
  return `${userId}/${complaintId}/${sanitizeStorageFileName(fileName)}`;
}

function isPdfPath(filePath: string, evidenceName: string): boolean {
  return (
    filePath.toLowerCase().endsWith(".pdf") ||
    evidenceName.toLowerCase().endsWith(".pdf")
  );
}

export interface PortalDataPayload {
  categories: ComplaintCategory[];
  locations: ComplaintLocation[];
  complaints: Complaint[];
  staffAccounts: StaffAccountOption[];
  profiles: ProfileRecord[];
  errors: string[];
}

export async function fetchPortalData(
  supabase: SupabaseClient,
  currentUser: AuthenticatedProfile
): Promise<PortalDataPayload> {
  const errors: string[] = [];
  const isAdmin = currentUser.roleName === "admin";

  const categoriesQuery = isAdmin
    ? supabase
        .from("complaint_categories")
        .select("category_id, category_name, description, is_active, created_at")
        .order("category_name", { ascending: true })
    : supabase
        .from("complaint_categories")
        .select("category_id, category_name, description, is_active, created_at")
        .eq("is_active", true)
        .order("category_name", { ascending: true });

  const locationsQuery = isAdmin
    ? supabase
        .from("complaint_locations")
        .select(
          "location_id, location_name, location_description, is_active, created_at"
        )
        .order("location_name", { ascending: true })
    : supabase
        .from("complaint_locations")
        .select(
          "location_id, location_name, location_description, is_active, created_at"
        )
        .eq("is_active", true)
        .order("location_name", { ascending: true });

  let complaintsQuery = supabase
    .from("complaints")
    .select(
      "complaint_id, student_id, staff_id, admin_id, complaint_title, complaint_description, complaint_status, complaint_date, category_id, location_id, resolved_at"
    )
    .order("complaint_date", { ascending: false });

  if (currentUser.roleName === "student") {
    complaintsQuery = complaintsQuery.eq("student_id", currentUser.id);
  } else if (currentUser.roleName === "staff") {
    complaintsQuery = complaintsQuery.eq("staff_id", currentUser.id);
  }

  const [catRes, locRes, cmpRes] = await Promise.all([
    categoriesQuery,
    locationsQuery,
    complaintsQuery,
  ]);

  if (catRes.error) errors.push(`Categories: ${catRes.error.message}`);
  if (locRes.error) errors.push(`Locations: ${locRes.error.message}`);
  if (cmpRes.error) errors.push(`Complaints: ${cmpRes.error.message}`);

  const categories = (catRes.data ?? []) as ComplaintCategory[];
  const locations = (locRes.data ?? []) as ComplaintLocation[];
  const rawComplaints = cmpRes.data ?? [];

  let profiles: ProfileRecord[] = [];
  const staffAccounts: StaffAccountOption[] = [];
  const profileMap = new Map<string, ProfileRecord>();

  // Only Admin has RLS permission to view all profiles.
  if (isAdmin) {
    const [profRes, roleRes] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "id, full_name, role_id, created_at, student_nim, faculty, study_program, staff_title, department"
        )
        .order("full_name", { ascending: true }),
      supabase.from("roles").select("id, role_name"),
    ]);

    if (profRes.error) errors.push(`Profiles: ${profRes.error.message}`);
    if (roleRes.error) errors.push(`Roles: ${roleRes.error.message}`);

    profiles = (profRes.data ?? []) as ProfileRecord[];
    const roles = (roleRes.data ?? []) as RoleRecord[];

    const staffRoleIds = new Set<number>(
      roles
        .filter((r) => normalizeRoleName(r.role_name, r.id) === "staff")
        .map((r) => Number(r.id))
    );

    for (const p of profiles) {
      profileMap.set(p.id, p);
      if (staffRoleIds.has(Number(p.role_id))) {
        staffAccounts.push({
          id: p.id,
          fullName: p.full_name?.trim() || "Staff Member",
          staffTitle: p.staff_title,
          department: p.department,
        });
      }
    }
  }

  const complaintIds = rawComplaints.map((c) => Number(c.complaint_id));

  let rawEvidences: Array<{
    evidence_id: number;
    complaint_id: number;
    evidence_name: string;
    file_path: string;
    uploaded_by: string;
    created_at: string;
    evidence_type: string;
  }> = [];
  let rawUpdates: ComplaintUpdate[] = [];
  let rawFeedbacks: Array<{
    feedback_id: number;
    complaint_id: number;
    feedback_date: string;
    feedback_comment: string | null;
    feedback_rating: number;
  }> = [];

  if (complaintIds.length > 0) {
    const [evRes, updRes, fbRes] = await Promise.all([
      supabase
        .from("evidences")
        .select(
          "evidence_id, complaint_id, evidence_name, file_path, uploaded_by, created_at, evidence_type"
        )
        .in("complaint_id", complaintIds)
        .order("created_at", { ascending: false }),
      supabase
        .from("complaint_updates")
        .select(
          "update_id, complaint_id, updated_by, old_status, new_status, progress_note, created_at"
        )
        .in("complaint_id", complaintIds)
        .order("created_at", { ascending: true }),
      supabase
        .from("feedback")
        .select(
          "feedback_id, complaint_id, feedback_date, feedback_comment, feedback_rating"
        )
        .in("complaint_id", complaintIds),
    ]);

    if (evRes.error) errors.push(`Evidences: ${evRes.error.message}`);
    if (updRes.error) errors.push(`Updates: ${updRes.error.message}`);
    if (fbRes.error) errors.push(`Feedback: ${fbRes.error.message}`);

    rawEvidences = evRes.data ?? [];
    rawUpdates = (updRes.data ?? []) as ComplaintUpdate[];
    rawFeedbacks = fbRes.data ?? [];
  }

  // Generate signed URLs for private bucket files; never use getPublicUrl().
  const signedUrlMap = new Map<string, string | null>();
  const uniquePaths = Array.from(
    new Set(rawEvidences.map((e) => e.file_path).filter(Boolean))
  );

  if (uniquePaths.length > 0) {
    const { data: signedList, error: signedErr } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .createSignedUrls(uniquePaths, 60 * 60);

    if (signedErr) {
      errors.push(`Evidence previews: ${signedErr.message}`);
    } else if (Array.isArray(signedList)) {
      for (const item of signedList) {
        if (item.path && !item.error && item.signedUrl) {
          signedUrlMap.set(item.path, item.signedUrl);
        }
      }
    }
  }

  const categoryMap = new Map<number, ComplaintCategory>(
    categories.map((c) => [Number(c.category_id), c])
  );
  const locationMap = new Map<number, ComplaintLocation>(
    locations.map((l) => [Number(l.location_id), l])
  );

  const evidencesByComplaint = new Map<number, Evidence[]>();
  for (const ev of rawEvidences) {
    const cid = Number(ev.complaint_id);
    const list = evidencesByComplaint.get(cid) ?? [];
    list.push({
      evidenceID: Number(ev.evidence_id),
      complaintID: cid,
      evidenceName: ev.evidence_name,
      filePath: ev.file_path,
      signedUrl: signedUrlMap.get(ev.file_path) ?? null,
      uploadedBy: ev.uploaded_by,
      evidenceType:
        ev.evidence_type === "resolution" ? "resolution" : "complaint",
      evidenceDate: ev.created_at,
      isPdf: isPdfPath(ev.file_path, ev.evidence_name),
    });
    evidencesByComplaint.set(cid, list);
  }

  const updatesByComplaint = new Map<number, ComplaintUpdate[]>();
  for (const upd of rawUpdates) {
    const cid = Number(upd.complaint_id);
    const list = updatesByComplaint.get(cid) ?? [];
    let updatedByName: string | null = null;
    if (upd.updated_by === currentUser.id) {
      updatedByName = currentUser.userName;
    } else if (isAdmin && upd.updated_by) {
      updatedByName =
        profileMap.get(upd.updated_by)?.full_name?.trim() || "CampusCare User";
    } else if (upd.updated_by) {
      updatedByName = "CampusCare Staff / Admin";
    }
    list.push({
      ...upd,
      update_id: Number(upd.update_id),
      complaint_id: cid,
      updatedByName,
    });
    updatesByComplaint.set(cid, list);
  }

  const feedbackByComplaint = new Map<number, Feedback>();
  for (const fb of rawFeedbacks) {
    const cid = Number(fb.complaint_id);
    feedbackByComplaint.set(cid, {
      feedbackID: Number(fb.feedback_id),
      complaintID: cid,
      feedbackRating: Number(fb.feedback_rating),
      feedbackComment: fb.feedback_comment,
      feedbackDate: fb.feedback_date,
    });
  }

  const complaints: Complaint[] = rawComplaints.map((c) => {
    const cid = Number(c.complaint_id);
    const catId = c.category_id !== null ? Number(c.category_id) : null;
    const locId = c.location_id !== null ? Number(c.location_id) : null;

    const categoryName =
      (catId !== null && categoryMap.get(catId)?.category_name) ||
      (catId !== null ? `Category #${catId}` : "Uncategorized");
    const locationName =
      (locId !== null && locationMap.get(locId)?.location_name) ||
      (locId !== null ? `Location #${locId}` : "Campus Location");

    let studentName = "Campus Student";
    let studentNim: string | null = null;
    let staffName: string | null = c.staff_id ? "Assigned Campus Staff" : null;
    let staffDepartment: string | null = null;

    if (currentUser.roleName === "student") {
      studentName = currentUser.userName;
      studentNim = currentUser.studentNim;
    } else if (currentUser.roleName === "staff") {
      staffName = currentUser.userName;
      staffDepartment = currentUser.department;
    } else if (isAdmin) {
      const stu = profileMap.get(c.student_id);
      const stf = c.staff_id ? profileMap.get(c.staff_id) : undefined;
      studentName = stu?.full_name?.trim() || "Student";
      studentNim = stu?.student_nim ?? null;
      staffName = c.staff_id
        ? stf?.full_name?.trim() || "Assigned Staff"
        : null;
      staffDepartment = stf?.department ?? null;
    }

    return {
      complaintID: cid,
      studentID: c.student_id,
      staffID: c.staff_id ?? null,
      adminID: c.admin_id ?? null,
      categoryID: catId,
      locationID: locId,
      complaintCategory: categoryName,
      complaintLocation: locationName,
      complaintTitle: c.complaint_title,
      complaintDescription: c.complaint_description,
      complaintStatus: normalizeComplaintStatus(c.complaint_status),
      complaintDate: c.complaint_date,
      resolvedDate: c.resolved_at ?? null,
      evidences: evidencesByComplaint.get(cid) ?? [],
      updates: updatesByComplaint.get(cid) ?? [],
      feedback: feedbackByComplaint.get(cid) ?? null,
      staffName,
      staffDepartment,
      studentName,
      studentNim,
    };
  });

  return {
    categories,
    locations,
    complaints,
    staffAccounts,
    profiles,
    errors,
  };
}

export async function uploadComplaintEvidence(
  supabase: SupabaseClient,
  params: {
    userId: string;
    complaintId: number;
    file: File;
    evidenceType: DbEvidenceType;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const validation = validateEvidenceFile(params.file);
  if (!validation.ok) return validation;

  const storagePath = buildEvidenceStoragePath(
    params.userId,
    params.complaintId,
    params.file.name
  );

  const { error: uploadError } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(storagePath, params.file, {
      contentType: params.file.type,
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      error: `Failed to upload file: ${uploadError.message}`,
    };
  }

  const { error: insertError } = await supabase.from("evidences").insert({
    complaint_id: params.complaintId,
    evidence_name: params.file.name,
    file_path: storagePath,
    uploaded_by: params.userId,
    evidence_type: params.evidenceType,
  });

  if (insertError) {
    // Clean up orphaned file when metadata insert is rejected.
    await supabase.storage.from(SUPABASE_BUCKET).remove([storagePath]);
    return {
      ok: false,
      error: `File uploaded but metadata could not be saved: ${insertError.message}`,
    };
  }

  return { ok: true };
}

export async function createStudentComplaint(
  supabase: SupabaseClient,
  params: {
    studentId: string;
    categoryId: number;
    locationId: number;
    title: string;
    description: string;
    evidenceFile: File | null;
  }
): Promise<
  | { ok: true; complaintId: number; warning?: string }
  | { ok: false; error: string }
> {
  if (params.evidenceFile) {
    const fileValidation = validateEvidenceFile(params.evidenceFile);
    if (!fileValidation.ok) return fileValidation;
  }

  const { data: created, error: createError } = await supabase
    .from("complaints")
    .insert({
      student_id: params.studentId,
      staff_id: null,
      admin_id: null,
      category_id: params.categoryId,
      location_id: params.locationId,
      complaint_title: params.title.trim(),
      complaint_description: params.description.trim(),
      complaint_status: "pending",
    })
    .select("complaint_id")
    .single();

  if (createError || !created) {
    return {
      ok: false,
      error:
        createError?.message || "Unable to submit your complaint right now.",
    };
  }

  const complaintId = Number(created.complaint_id);

  if (params.evidenceFile) {
    const uploadRes = await uploadComplaintEvidence(supabase, {
      userId: params.studentId,
      complaintId,
      file: params.evidenceFile,
      evidenceType: "complaint",
    });

    if (!uploadRes.ok) {
      return {
        ok: true,
        complaintId,
        warning: `Complaint #${complaintId} was saved, but evidence failed: ${uploadRes.error}`,
      };
    }
  }

  return { ok: true, complaintId };
}

export async function updateStaffComplaint(
  supabase: SupabaseClient,
  params: {
    staffId: string;
    complaint: Complaint;
    nextStatus: DbComplaintStatus;
    progressNote: string;
    resolutionFile: File | null;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (params.resolutionFile) {
    const fileValidation = validateEvidenceFile(params.resolutionFile);
    if (!fileValidation.ok) return fileValidation;
  }

  const trimmedNote = params.progressNote.trim();
  const statusChanged = params.nextStatus !== params.complaint.complaintStatus;

  if (!statusChanged && !trimmedNote && !params.resolutionFile) {
    return {
      ok: false,
      error: "Please change the status, add a progress note, or attach evidence.",
    };
  }

  if (statusChanged) {
    const { error: statusError } = await supabase
      .from("complaints")
      .update({ complaint_status: params.nextStatus })
      .eq("complaint_id", params.complaint.complaintID)
      .eq("staff_id", params.staffId);

    if (statusError) {
      return {
        ok: false,
        error: `Unable to update status: ${statusError.message}`,
      };
    }
  }

  if (trimmedNote) {
    const { error: noteError } = await supabase
      .from("complaint_updates")
      .insert({
        complaint_id: params.complaint.complaintID,
        updated_by: params.staffId,
        progress_note: trimmedNote,
      });

    if (noteError) {
      return {
        ok: false,
        error: `Unable to save progress note: ${noteError.message}`,
      };
    }
  }

  if (params.resolutionFile) {
    const uploadRes = await uploadComplaintEvidence(supabase, {
      userId: params.staffId,
      complaintId: params.complaint.complaintID,
      file: params.resolutionFile,
      evidenceType: "resolution",
    });
    if (!uploadRes.ok) return uploadRes;
  }

  return { ok: true };
}

export async function updateAdminComplaint(
  supabase: SupabaseClient,
  params: {
    adminId: string;
    complaint: Complaint;
    nextStaffId: string;
    nextStatus: DbComplaintStatus;
    progressNote: string;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const currentStaffId = params.complaint.staffID ?? "";
  const targetStaffId = params.nextStaffId.trim();
  const staffChanged = Boolean(targetStaffId && targetStaffId !== currentStaffId);
  const statusChanged = params.nextStatus !== params.complaint.complaintStatus;
  const trimmedNote = params.progressNote.trim();

  if (!staffChanged && !statusChanged && !trimmedNote) {
    return {
      ok: false,
      error: "No changes to save.",
    };
  }

  if (staffChanged) {
    const { error: assignError } = await supabase.rpc("assign_complaint", {
      p_complaint_id: params.complaint.complaintID,
      p_staff_id: targetStaffId,
    });
    if (assignError) {
      return {
        ok: false,
        error: `Staff assignment failed: ${assignError.message}`,
      };
    }
  }

  if (statusChanged) {
    const { error: statusError } = await supabase
      .from("complaints")
      .update({ complaint_status: params.nextStatus })
      .eq("complaint_id", params.complaint.complaintID);

    if (statusError) {
      return {
        ok: false,
        error: `Status update failed: ${statusError.message}`,
      };
    }
  }

  if (trimmedNote) {
    const { error: noteError } = await supabase
      .from("complaint_updates")
      .insert({
        complaint_id: params.complaint.complaintID,
        updated_by: params.adminId,
        progress_note: trimmedNote,
      });

    if (noteError) {
      return {
        ok: false,
        error: `Unable to save admin note: ${noteError.message}`,
      };
    }
  }

  return { ok: true };
}

export async function deleteAdminComplaint(
  supabase: SupabaseClient,
  complaintId: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await supabase
    .from("complaints")
    .delete()
    .eq("complaint_id", complaintId);

  if (error) {
    return {
      ok: false,
      error: `Unable to delete complaint: ${error.message}`,
    };
  }
  return { ok: true };
}

export async function submitStudentFeedback(
  supabase: SupabaseClient,
  params: {
    complaintId: number;
    rating: number;
    comment: string;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rating = Math.round(params.rating);
  if (rating < 1 || rating > 5) {
    return { ok: false, error: "Rating must be between 1 and 5 stars." };
  }

  const { error } = await supabase.from("feedback").insert({
    complaint_id: params.complaintId,
    feedback_rating: rating,
    feedback_comment: params.comment.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      error: `Unable to submit feedback: ${error.message}`,
    };
  }

  return { ok: true };
}

export async function deleteAdminFeedback(
  supabase: SupabaseClient,
  feedbackId: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await supabase
    .from("feedback")
    .delete()
    .eq("feedback_id", feedbackId);

  if (error) {
    return {
      ok: false,
      error: `Unable to delete feedback: ${error.message}`,
    };
  }
  return { ok: true };
}

export async function saveAdminCategory(
  supabase: SupabaseClient,
  params: {
    categoryId?: number;
    categoryName: string;
    description: string;
    isActive: boolean;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const name = params.categoryName.trim();
  if (!name) return { ok: false, error: "Category name is required." };

  const payload = {
    category_name: name,
    description: params.description.trim() || null,
    is_active: params.isActive,
  };

  if (params.categoryId) {
    const { error } = await supabase
      .from("complaint_categories")
      .update(payload)
      .eq("category_id", params.categoryId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase
      .from("complaint_categories")
      .insert(payload);
    if (error) return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function deleteAdminCategory(
  supabase: SupabaseClient,
  categoryId: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await supabase
    .from("complaint_categories")
    .delete()
    .eq("category_id", categoryId);
  if (error) {
    if (error.message.toLowerCase().includes("foreign key")) {
      return {
        ok: false,
        error:
          "Cannot delete a category referenced by existing complaints. Deactivate it instead.",
      };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function saveAdminLocation(
  supabase: SupabaseClient,
  params: {
    locationId?: number;
    locationName: string;
    locationDescription: string;
    isActive: boolean;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const name = params.locationName.trim();
  if (!name) return { ok: false, error: "Location name is required." };

  const payload = {
    location_name: name,
    location_description: params.locationDescription.trim() || null,
    is_active: params.isActive,
  };

  if (params.locationId) {
    const { error } = await supabase
      .from("complaint_locations")
      .update(payload)
      .eq("location_id", params.locationId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase
      .from("complaint_locations")
      .insert(payload);
    if (error) return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function deleteAdminLocation(
  supabase: SupabaseClient,
  locationId: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await supabase
    .from("complaint_locations")
    .delete()
    .eq("location_id", locationId);
  if (error) {
    if (error.message.toLowerCase().includes("foreign key")) {
      return {
        ok: false,
        error:
          "Cannot delete a location referenced by existing complaints. Deactivate it instead.",
      };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function updateMyProfileRpc(
  supabase: SupabaseClient,
  params: {
    fullName: string;
    studentNim?: string | null;
    faculty?: string | null;
    studyProgram?: string | null;
    staffTitle?: string | null;
    department?: string | null;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const fullName = params.fullName.trim();
  if (!fullName) {
    return { ok: false, error: "Full name is required." };
  }

  const { error } = await supabase.rpc("update_my_profile", {
    p_full_name: fullName,
    p_student_nim: params.studentNim?.trim() || null,
    p_faculty: params.faculty?.trim() || null,
    p_study_program: params.studyProgram?.trim() || null,
    p_staff_title: params.staffTitle?.trim() || null,
    p_department: params.department?.trim() || null,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function createSignedEvidenceUrl(
  supabase: SupabaseClient,
  filePath: string
): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .createSignedUrl(filePath, 60 * 60);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
