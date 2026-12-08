"use client";

import React, { useEffect, useState } from "react";
import { formatShortDate, formatTicketId } from "@/lib/formatters";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import {
  ComplaintUpdatesList,
  EvidenceGallery,
} from "@/components/ComplaintDetailsShared";
import {
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type Complaint,
  type ComplaintStatus,
  type StaffAccountOption,
} from "@/types/campuscare";

export function AdminComplaintModal({
  complaint,
  staffAccounts,
  deactivatedStaffIds,
  onClose,
  onSave,
  onDeleteComplaint,
  onDeleteFeedback,
  onPreviewImage,
}: {
  complaint: Complaint | null;
  staffAccounts: StaffAccountOption[];
  deactivatedStaffIds: Set<string>;
  onClose: () => void;
  onSave: (payload: {
    complaintID: number;
    complaintStatus: ComplaintStatus;
    staffID: string;
    progressNote?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteComplaint: (
    complaintId: number
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteFeedback: (
    feedbackId: number
  ) => Promise<{ ok: boolean; error?: string }>;
  onPreviewImage: (url: string) => void;
}) {
  const [editStaffId, setEditStaffId] = useState("");
  const [editStatus, setEditStatus] = useState<ComplaintStatus>("pending");
  const [editNote, setEditNote] = useState("");
  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    if (!complaint) return;
    setEditStaffId(complaint.staffID ?? "");
    setEditStatus(complaint.complaintStatus);
    setEditNote("");
    setModalError("");
  }, [complaint]);

  useEffect(() => {
    if (!complaint) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [complaint, onClose]);

  if (!complaint) return null;

  const feedback = complaint.feedback;
  const activeStaffAccounts = staffAccounts.filter(
    (st) => !deactivatedStaffIds.has(st.id)
  );
  const currentStaffDeactivated = Boolean(
    complaint.staffID && deactivatedStaffIds.has(complaint.staffID)
  );

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modalSaving) return;

    if (complaint.staffID && !editStaffId) {
      setModalError(
        "An assigned complaint cannot be unassigned here. Select a staff member."
      );
      return;
    }

    if (
      editStaffId &&
      editStaffId !== (complaint.staffID ?? "") &&
      deactivatedStaffIds.has(editStaffId)
    ) {
      setModalError(
        "Cannot assign complaint to a deactivated staff account. Select an active staff member."
      );
      return;
    }

    setModalSaving(true);
    setModalError("");
    const res = await onSave({
      complaintID: complaint.complaintID,
      complaintStatus: editStatus,
      staffID: editStaffId,
      progressNote: editNote,
    });
    setModalSaving(false);

    if (!res.ok) {
      setModalError(res.error ?? "Unable to update complaint.");
      return;
    }

    onClose();
  };

  const handleDelete = async () => {
    if (modalSaving) return;
    if (
      !window.confirm(
        `Delete complaint ${formatTicketId(complaint.complaintID)} permanently?`
      )
    ) {
      return;
    }
    setModalSaving(true);
    const res = await onDeleteComplaint(complaint.complaintID);
    setModalSaving(false);
    if (!res.ok) {
      setModalError(res.error ?? "Unable to delete complaint.");
      return;
    }
    onClose();
  };

  const handleDeleteFeedback = async (feedbackId: number) => {
    if (modalSaving) return;
    if (!window.confirm("Delete this student feedback?")) return;
    setModalSaving(true);
    const res = await onDeleteFeedback(feedbackId);
    setModalSaving(false);
    if (!res.ok) {
      setModalError(res.error ?? "Unable to delete feedback.");
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="admin-modal">
        <form onSubmit={handleSaveDetails}>
          <div className="admin-modal-header">
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "4px" }}>
                <span className="admin-eyebrow" style={{ marginBottom: 0 }}>
                  {formatTicketId(complaint.complaintID)} · Complaint details
                </span>
                <UrgencyBadge
                  complaintStatus={complaint.complaintStatus}
                  complaintDate={complaint.complaintDate}
                  staffID={complaint.staffID}
                  showAge
                />
              </div>
              <h2
                id="admin-modal-title"
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "22px",
                  color: "#060817",
                }}
              >
                {complaint.complaintTitle}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close modal"
              onClick={onClose}
              className="btn btn-secondary btn-sm"
              style={{ padding: "6px 12px" }}
            >
              ✕
            </button>
          </div>

          <div className="admin-modal-body">
            <div
              className="admin-modal-grid"
              style={{
                gap: "16px",
                marginBottom: "20px",
                fontSize: "13.5px",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "11px",
                    textTransform: "uppercase",
                    color: "#7A8499",
                    fontWeight: 700,
                  }}
                >
                  Student
                </div>
                <div>{complaint.studentName}</div>
              </div>
              <div>
                <div
                  style={{
                    fontSize: "11px",
                    textTransform: "uppercase",
                    color: "#7A8499",
                    fontWeight: 700,
                  }}
                >
                  Student ID (NIM)
                </div>
                <div>{complaint.studentNim ?? "-"}</div>
              </div>
              <div>
                <div
                  style={{
                    fontSize: "11px",
                    textTransform: "uppercase",
                    color: "#7A8499",
                    fontWeight: 700,
                  }}
                >
                  Category
                </div>
                <div>{complaint.complaintCategory}</div>
              </div>
              <div>
                <div
                  style={{
                    fontSize: "11px",
                    textTransform: "uppercase",
                    color: "#7A8499",
                    fontWeight: 700,
                  }}
                >
                  Submitted
                </div>
                <div>{formatShortDate(complaint.complaintDate)}</div>
              </div>
            </div>

            <div style={{ marginBottom: "18px" }}>
              <div
                style={{
                  fontSize: "11px",
                  textTransform: "uppercase",
                  color: "#7A8499",
                  fontWeight: 700,
                  marginBottom: "6px",
                }}
              >
                Location &amp; Description
              </div>
              <div
                style={{
                  background: "#F4F6F9",
                  padding: "14px",
                  borderRadius: "12px",
                  fontSize: "13.5px",
                }}
              >
                <strong style={{ display: "block", marginBottom: "4px" }}>
                  {complaint.complaintLocation}
                </strong>
                {complaint.complaintDescription}
              </div>
            </div>

            <div
              className="admin-modal-grid"
              style={{
                gap: "16px",
                marginBottom: "16px",
              }}
            >
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="modal-assign-staff">
                  Assigned Staff (via RPC)
                </label>
                <select
                  id="modal-assign-staff"
                  className="form-select"
                  value={editStaffId}
                  onChange={(e) => setEditStaffId(e.target.value)}
                >
                  <option value="">
                    {complaint.staffID ? "Select Staff" : "Unassigned"}
                  </option>
                  {currentStaffDeactivated && complaint.staffID && (
                    <option value={complaint.staffID} disabled>
                      {complaint.staffName ?? "Assigned Staff"} (Deactivated ·
                      Historical)
                    </option>
                  )}
                  {activeStaffAccounts.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.fullName} ({st.department ?? "Staff"})
                    </option>
                  ))}
                </select>
                {currentStaffDeactivated && (
                  <small style={{ display: "block", marginTop: "6px", color: "#b45309" }}>
                    The currently assigned Staff account is deactivated. Select
                    an active Staff member to reassign this complaint.
                  </small>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="modal-status">
                  Status
                </label>
                <select
                  id="modal-status"
                  className="form-select"
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as ComplaintStatus)
                  }
                >
                  {COMPLAINT_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {getStatusLabel(st)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="modal-admin-note">
                Admin Note (Optional)
              </label>
              <textarea
                id="modal-admin-note"
                className="form-control"
                rows={2}
                placeholder="Add an internal/status note..."
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: "18px" }}>
              <div
                style={{
                  fontSize: "11px",
                  textTransform: "uppercase",
                  color: "#7A8499",
                  fontWeight: 700,
                  marginBottom: "8px",
                }}
              >
                Evidence Attachments
              </div>
              <EvidenceGallery
                evidences={complaint.evidences}
                onPreviewImage={onPreviewImage}
              />
            </div>

            <div style={{ marginBottom: "18px" }}>
              <div
                style={{
                  fontSize: "11px",
                  textTransform: "uppercase",
                  color: "#7A8499",
                  fontWeight: 700,
                  marginBottom: "4px",
                }}
              >
                Status &amp; Progress History
              </div>
              <ComplaintUpdatesList updates={complaint.updates} />
            </div>

            {feedback && (
              <div
                style={{
                  background: "#F4F6F9",
                  padding: "14px",
                  borderRadius: "12px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: "#d97706", fontWeight: 700 }}>
                    {"★".repeat(feedback.feedbackRating)} (
                    {feedback.feedbackRating}/5)
                  </div>
                  {feedback.feedbackComment && (
                    <div style={{ fontSize: "13px", marginTop: "4px" }}>
                      &ldquo;{feedback.feedbackComment}&rdquo;
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={modalSaving}
                  onClick={() => handleDeleteFeedback(feedback.feedbackID)}
                >
                  Delete Feedback
                </button>
              </div>
            )}

            {modalError && (
              <div
                className="alert alert-danger"
                style={{ marginTop: "14px", marginBottom: 0 }}
              >
                <span>{modalError}</span>
              </div>
            )}
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={modalSaving}
              onClick={handleDelete}
            >
              Delete Complaint
            </button>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalSaving}
                className="btn btn-primary btn-sm"
              >
                {modalSaving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
