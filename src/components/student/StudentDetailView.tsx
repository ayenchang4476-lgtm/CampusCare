"use client";

import React, { useEffect, useState } from "react";
import {
  formatLongDate,
  formatShortDate,
  formatTicketId,
} from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  ComplaintUpdatesList,
  EvidenceGallery,
} from "@/components/ComplaintDetailsShared";
import type { Complaint } from "@/types/campuscare";
import type { StudentView } from "./StudentHomeView";

const RATING_LABELS: Record<number, string> = {
  1: "1/5 - Very Poor",
  2: "2/5 - Unsatisfactory",
  3: "3/5 - Satisfactory",
  4: "4/5 - Good",
  5: "5/5 - Excellent!",
};

export function StudentDetailView({
  complaint,
  isAdminPreview = false,
  onSubmitFeedback,
  onPreviewImage,
  onNavigate,
}: {
  complaint: Complaint | null;
  isAdminPreview?: boolean;
  onSubmitFeedback: (
    complaintId: number,
    rating: number,
    comment: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onPreviewImage: (url: string) => void;
  onNavigate: (view: StudentView, complaintId?: number) => void;
}) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    setRating(5);
    setHoverRating(0);
    setComment("");
  }, [complaint?.complaintID]);

  if (!complaint) {
    return (
      <div className="container" style={{ maxWidth: "840px" }}>
        <div className="modern-card" style={{ textAlign: "center" }}>
          <h3>Complaint Not Found</h3>
          <p style={{ color: "var(--color-slate)", margin: "8px 0 18px" }}>
            This complaint is no longer available.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("history")}
            className="btn btn-primary btn-sm"
          >
            Back to History
          </button>
        </div>
      </div>
    );
  }

  const st = complaint.complaintStatus;
  const progressWidth =
    st === "resolved" || st === "rejected"
      ? "100%"
      : st === "in_progress"
      ? "60%"
      : complaint.staffID
      ? "38%"
      : "15%";

  return (
    <div className="container" style={{ maxWidth: "960px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <button
          type="button"
          onClick={() => onNavigate("history")}
          className="back-btn"
          style={{ marginBottom: 0 }}
        >
          ← Back to History
        </button>
      </div>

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
              {formatTicketId(complaint.complaintID)}
            </span>{" "}
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "var(--color-slate)",
                marginLeft: "8px",
              }}
            >
              {complaint.complaintCategory}
            </span>
            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "28px",
                margin: "10px 0 6px",
              }}
            >
              {complaint.complaintTitle}
            </h1>
            <p style={{ fontSize: "13px", color: "var(--color-slate)" }}>
              {formatLongDate(complaint.complaintDate)} ·{" "}
              {complaint.complaintLocation}
            </p>
          </div>
          <StatusBadge status={complaint.complaintStatus} large />
        </div>
      </div>

      <div className="status-tracker-card">
        <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "20px" }}>
          Progress Tracking
        </h3>
        <div className="timeline-steps">
          <div
            className="timeline-progress-bar"
            style={{ width: progressWidth }}
          />
          <div
            className={`timeline-step ${
              st === "pending" && !complaint.staffID ? "current" : "completed"
            }`}
          >
            <div className="step-node">✓</div>
            <div className="step-title">Submitted</div>
            <div className="step-desc">
              {formatShortDate(complaint.complaintDate)}
            </div>
          </div>
          <div
            className={`timeline-step ${
              st === "resolved" || st === "rejected"
                ? "completed"
                : st === "in_progress" || complaint.staffID
                ? "current"
                : ""
            }`}
          >
            <div className="step-node">
              {st === "resolved" || st === "rejected" ? "✓" : "2"}
            </div>
            <div className="step-title">Handled by Staff</div>
            <div className="step-desc">
              {complaint.staffName ?? "Awaiting Assignment"}
            </div>
          </div>
          <div
            className={`timeline-step ${
              st === "resolved" || st === "rejected" ? "completed" : ""
            }`}
          >
            <div className="step-node">
              {st === "resolved" ? "✓" : st === "rejected" ? "✕" : "3"}
            </div>
            <div className="step-title">
              {st === "rejected" ? "Rejected" : "Resolved"}
            </div>
            <div className="step-desc">
              {complaint.resolvedDate
                ? formatShortDate(complaint.resolvedDate)
                : st === "rejected"
                ? "Closed"
                : "In Queue"}
            </div>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="modern-card">
          <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
            Complaint Details
          </h3>
          <p style={{ marginBottom: "20px", lineHeight: 1.65 }}>
            {complaint.complaintDescription}
          </p>
          <div className="reporter-box">
            <div>
              <span className="eyebrow-label">Assigned Staff</span>
              <strong>{complaint.staffName ?? "Pending assignment"}</strong>
            </div>
          </div>

          <h4
            style={{
              fontFamily: "var(--font-serif)",
              marginTop: "18px",
              marginBottom: "6px",
            }}
          >
            Progress &amp; Status History
          </h4>
          <ComplaintUpdatesList updates={complaint.updates} />
        </div>

        <div className="modern-card">
          <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
            Evidence Attachments
          </h3>
          <EvidenceGallery
            evidences={complaint.evidences}
            onPreviewImage={onPreviewImage}
          />
        </div>
      </div>

      {complaint.complaintStatus === "resolved" && (
        <div className="modern-card" style={{ border: "2px solid #bbf7d0" }}>
          <h2 style={{ fontFamily: "var(--font-serif)", marginBottom: "8px" }}>
            Service Satisfaction Feedback
          </h2>
          {complaint.feedback ? (
            <div className="feedback-saved">
              <div style={{ fontSize: "24px", color: "#f59e0b" }}>
                {"★".repeat(complaint.feedback.feedbackRating)}
                {"☆".repeat(5 - complaint.feedback.feedbackRating)}
              </div>
              {complaint.feedback.feedbackComment && (
                <p style={{ margin: "10px 0 16px" }}>
                  &ldquo;{complaint.feedback.feedbackComment}&rdquo;
                </p>
              )}
              <button
                type="button"
                onClick={() => onNavigate("home")}
                className="btn btn-secondary btn-sm"
              >
                Back to Home
              </button>
            </div>
          ) : isAdminPreview ? (
            <p style={{ color: "var(--color-slate)", fontSize: "14px" }}>
              No feedback submitted by this student yet. (Feedback submission is
              disabled in Admin Preview Mode.)
            </p>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (submittingFeedback) return;
                setSubmittingFeedback(true);
                const res = await onSubmitFeedback(
                  complaint.complaintID,
                  rating,
                  comment
                );
                setSubmittingFeedback(false);
                if (res.ok) setComment("");
              }}
            >
              <div className="star-rating-row" style={{ flexWrap: "wrap" }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`Rate ${s} out of 5 stars`}
                    onClick={() => setRating(s)}
                    onMouseEnter={() => setHoverRating(s)}
                    onMouseLeave={() => setHoverRating(0)}
                    className={`star-btn ${
                      s <= (hoverRating || rating) ? "active" : ""
                    }`}
                  >
                    ★
                  </button>
                ))}
                <span style={{ fontSize: "13px", color: "#d97706" }}>
                  {RATING_LABELS[hoverRating || rating]}
                </span>
              </div>
              <div className="form-group">
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Write your feedback..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submittingFeedback}
                className="btn-pill-arrow btn-primary"
              >
                <span>
                  {submittingFeedback ? "Submitting..." : "Submit Feedback"}
                </span>
                <span className="arrow-circle">→</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
