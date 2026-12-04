"use client";

import React from "react";
import { formatLongDate, formatTicketId } from "@/lib/formatters";
import type { Complaint, Feedback } from "@/types/campuscare";
import type { StaffView } from "./StaffOverviewView";

export type ComplaintWithFeedback = Complaint & { feedback: Feedback };

export function StaffFeedbackView({
  feedbackList,
  avgRating,
  onNavigate,
}: {
  feedbackList: ComplaintWithFeedback[];
  avgRating: string;
  onNavigate: (view: StaffView, complaintId?: number) => void;
}) {
  return (
    <div className="container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Student Feedback</h1>
          <p className="section-subtitle">
            Ratings and comments on your resolved tickets
          </p>
        </div>
        <div className="modern-card" style={{ padding: "12px 20px" }}>
          Average: <strong style={{ color: "#d97706" }}>★ {avgRating}</strong>
        </div>
      </div>

      {feedbackList.length === 0 ? (
        <div className="modern-card" style={{ textAlign: "center" }}>
          No feedback submitted yet.
        </div>
      ) : (
        <div className="recent-reports-panel">
          {feedbackList.map((c) => {
            const { feedback } = c;
            return (
              <div key={c.complaintID} className="recent-report-row">
                <div className="recent-report-main">
                  <div className="recent-report-meta-top">
                    <span className="complaint-id">
                      {formatTicketId(c.complaintID)}
                    </span>
                    <span style={{ color: "#f59e0b", fontWeight: 700 }}>
                      {"★".repeat(feedback.feedbackRating)} (
                      {feedback.feedbackRating}/5)
                    </span>
                    <span className="recent-report-date">
                      {formatLongDate(feedback.feedbackDate)}
                    </span>
                  </div>
                  <h3 className="recent-report-title">{c.complaintTitle}</h3>
                  <p>
                    {feedback.feedbackComment
                      ? `“${feedback.feedbackComment}” — `
                      : ""}
                    <strong>{c.studentName}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("detail", c.complaintID)}
                  className="btn btn-secondary btn-sm"
                >
                  View Ticket →
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
