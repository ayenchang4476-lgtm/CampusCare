"use client";

import React, { useEffect, useRef, useState } from "react";
import { formatLongDate, formatTicketId } from "@/lib/formatters";
import { validateEvidenceFile } from "@/lib/supabase/campuscare";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  ComplaintUpdatesList,
  EvidenceGallery,
} from "@/components/ComplaintDetailsShared";
import type { FlashMessage } from "@/store";
import {
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type Complaint,
  type ComplaintStatus,
} from "@/types/campuscare";
import type { StaffView } from "./StaffOverviewView";

export function StaffDetailView({
  selected,
  isAdminPreview = false,
  onStaffUpdate,
  onFlash,
  onPreviewImage,
  onNavigate,
}: {
  selected: Complaint | null;
  isAdminPreview?: boolean;
  onStaffUpdate: (payload: {
    complaintID: number;
    complaintStatus: ComplaintStatus;
    progressNote: string;
    resolutionFile: File | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  onFlash: (flash: FlashMessage) => void;
  onPreviewImage: (url: string) => void;
  onNavigate: (view: StaffView) => void;
}) {
  const resFileRef = useRef<HTMLInputElement | null>(null);
  const [resStatus, setResStatus] = useState<ComplaintStatus>("in_progress");
  const [note, setNote] = useState("");
  const [resFile, setResFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selected) return;
    setResStatus(
      selected.complaintStatus === "pending"
        ? "in_progress"
        : selected.complaintStatus
    );
    setNote("");
    setResFile(null);
    if (resFileRef.current) resFileRef.current.value = "";
  }, [selected]);

  if (!selected) {
    return (
      <div className="container" style={{ maxWidth: "840px" }}>
        <div className="modern-card" style={{ textAlign: "center" }}>
          <h3>Assigned Complaint Not Found</h3>
          <p style={{ color: "var(--color-slate)", margin: "8px 0 18px" }}>
            This complaint is no longer assigned to you or could not be loaded.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("assigned")}
            className="btn btn-primary btn-sm"
          >
            Back to Assigned Queue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: "960px" }}>
      <button
        type="button"
        onClick={() => onNavigate("assigned")}
        className="back-btn"
      >
        ← Back to Assigned Complaints
      </button>

      <div className="modern-card" style={{ marginBottom: "24px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "16px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <span className="complaint-id">
              {formatTicketId(selected.complaintID)}
            </span>{" "}
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "var(--color-slate)",
                marginLeft: "8px",
              }}
            >
              {selected.complaintCategory}
            </span>
            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "28px",
                margin: "10px 0 6px",
              }}
            >
              {selected.complaintTitle}
            </h1>
            <p style={{ fontSize: "13px", color: "var(--color-slate)" }}>
              {selected.studentName} · {selected.complaintLocation} ·{" "}
              {formatLongDate(selected.complaintDate)}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <UrgencyBadge
              complaintStatus={selected.complaintStatus}
              complaintDate={selected.complaintDate}
              staffID={selected.staffID}
              showAge
            />
            <StatusBadge status={selected.complaintStatus} large />
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="modern-card">
          <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
            Resolution Update
          </h3>
          <p style={{ marginBottom: "20px", lineHeight: 1.65 }}>
            {selected.complaintDescription}
          </p>
          {isAdminPreview && (
            <div
              className="alert alert-info"
              style={{ marginBottom: "16px", fontSize: "13px" }}
            >
              Admin Preview Mode is read-only. Status updates, progress notes,
              and resolution uploads are disabled here.
            </div>
          )}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (isAdminPreview || saving) return;
              if (resFile) {
                const check = validateEvidenceFile(resFile);
                if (!check.ok) {
                  onFlash({ type: "danger", text: check.error });
                  return;
                }
              }

              setSaving(true);
              const res = await onStaffUpdate({
                complaintID: selected.complaintID,
                complaintStatus: resStatus,
                progressNote: note,
                resolutionFile: resFile,
              });
              setSaving(false);

              if (res.ok) {
                setNote("");
                setResFile(null);
                if (resFileRef.current) resFileRef.current.value = "";
              }
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="staff-status">
                Status
              </label>
              <select
                id="staff-status"
                className="form-select"
                value={resStatus}
                disabled={isAdminPreview}
                onChange={(e) =>
                  setResStatus(e.target.value as ComplaintStatus)
                }
              >
                {COMPLAINT_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {getStatusLabel(st)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="staff-note">
                Progress Note (Optional when changing status)
              </label>
              <textarea
                id="staff-note"
                className="form-control"
                rows={4}
                placeholder="Describe inspection findings, repairs completed, or next steps..."
                value={note}
                disabled={isAdminPreview}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="staff-res-file">
                Resolution Proof (Optional · PNG, JPG, WEBP, PDF up to 10MB)
              </label>
              <input
                ref={resFileRef}
                id="staff-res-file"
                type="file"
                accept="image/png, image/jpeg, image/webp, application/pdf"
                className="form-control"
                disabled={isAdminPreview}
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  if (f) {
                    const check = validateEvidenceFile(f);
                    if (!check.ok) {
                      onFlash({ type: "danger", text: check.error });
                      e.target.value = "";
                      setResFile(null);
                      return;
                    }
                  }
                  setResFile(f);
                }}
              />
            </div>
            <button
              type="submit"
              disabled={isAdminPreview || saving}
              className="btn-pill-arrow btn-primary"
            >
              <span>
                {isAdminPreview
                  ? "Disabled in Preview Mode"
                  : saving
                  ? "Saving..."
                  : "Save Progress / Update"}
              </span>
              <span className="arrow-circle">→</span>
            </button>
          </form>

          <h4
            style={{
              fontFamily: "var(--font-serif)",
              marginTop: "24px",
              marginBottom: "6px",
            }}
          >
            Status &amp; Progress History
          </h4>
          <ComplaintUpdatesList updates={selected.updates} />
        </div>

        <div className="modern-card">
          <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
            Evidence Gallery
          </h3>
          <EvidenceGallery
            evidences={selected.evidences}
            onPreviewImage={onPreviewImage}
            emptyText="No attachments uploaded."
          />
        </div>
      </div>
    </div>
  );
}
