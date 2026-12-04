"use client";

import React from "react";
import { formatShortDate, formatTicketId } from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Complaint } from "@/types/campuscare";

export type StudentView = "home" | "create" | "history" | "detail" | "profile";

const WORKFLOW_STEPS = [
  [
    "Submit Complaint",
    "Fill out the complaint form and select a category and location.",
  ],
  [
    "Upload Proof",
    "Attach supporting photos or PDF documents for verification.",
  ],
  [
    "Staff Resolution",
    "Assigned staff handle repairs and update progress.",
  ],
  [
    "Service Feedback",
    "Rate your satisfaction from 1–5 stars after completion.",
  ],
] as const;

export function StudentHomeView({
  complaints,
  dataLoading,
  onNavigate,
}: {
  complaints: Complaint[];
  dataLoading: boolean;
  onNavigate: (view: StudentView, complaintId?: number) => void;
}) {
  const totalC = complaints.length;
  const pendingC = complaints.filter(
    (c) => c.complaintStatus === "pending"
  ).length;
  const activeC = complaints.filter(
    (c) => c.complaintStatus === "in_progress"
  ).length;
  const resolvedC = complaints.filter(
    (c) => c.complaintStatus === "resolved"
  ).length;

  return (
    <div className="container">
      <section className="hero-card">
        <div style={{ position: "relative", zIndex: 2, maxWidth: "660px" }}>
          <div className="hero-tag">CampusCare Student Support Portal</div>
          <h1 className="hero-title">
            Your Voice Shapes a Better Campus Experience.
          </h1>
          <p className="hero-desc">
            Report facility issues, academic service delays, or campus
            environment concerns. Every submission is tracked transparently and
            resolved measurably by campus staff.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              onClick={() => onNavigate("create")}
              className="btn-pill-arrow btn-light"
            >
              <span>Submit Complaint Now</span>
              <span className="arrow-circle">→</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("history")}
              className="btn-pill-arrow btn-glass"
            >
              <span>Track Report Status</span>
              <span className="arrow-circle">↗</span>
            </button>
          </div>
        </div>
        <div className="hero-emblem" aria-hidden="true">
          <svg
            width="72"
            height="72"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        </div>
      </section>

      <section className="report-activity-section">
        <div className="report-activity-card">
          <div className="report-activity-header">
            <span>Your Report Activity</span>
            <span className="live-pill">
              <span className="live-pill-dot" />
              {dataLoading ? "SYNCING..." : "LIVE OVERVIEW"}
            </span>
          </div>
          <div className="activity-stats-grid">
            {[
              {
                n: totalC,
                label: "Total Complaints",
                color: "var(--color-midnight)",
              },
              { n: pendingC, label: "Pending Review", color: "#d97706" },
              { n: activeC, label: "In Progress", color: "#0284c7" },
              { n: resolvedC, label: "Resolved", color: "#16a34a" },
            ].map((s) => (
              <div key={s.label} className="activity-stat-box">
                <div>
                  <div className="stat-number" style={{ color: s.color }}>
                    {s.n}
                  </div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="quick-action-card">
          <div style={{ maxWidth: "620px" }}>
            <span className="eyebrow-label">
              Student Service Desk — Quick Action
            </span>
            <h3
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "24px",
                margin: "6px 0 8px",
              }}
            >
              Experiencing an Issue or Broken Facility Today?
            </h3>
            <p style={{ fontSize: "14px", color: "var(--color-slate)" }}>
              Submit a new report with supporting evidence photos, or open your
              complaint history to check staff progress.
            </p>
          </div>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => onNavigate("create")}
              className="btn-pill-arrow btn-primary"
            >
              <span>Submit a Complaint</span>
              <span className="arrow-circle">→</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("history")}
              className="btn btn-secondary"
            >
              Check History Only
            </button>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Your Recent Reports</h2>
            <p className="section-subtitle">
              Monitor the latest updates on complaints you have submitted
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("history")}
            className="btn btn-outline btn-sm"
          >
            View All Reports ({totalC}) →
          </button>
        </div>

        {dataLoading && complaints.length === 0 ? (
          <div
            className="modern-card"
            style={{ textAlign: "center", padding: "48px 24px" }}
          >
            Loading your complaints from Supabase...
          </div>
        ) : complaints.length === 0 ? (
          <div
            className="modern-card"
            style={{ textAlign: "center", padding: "48px 24px" }}
          >
            <h3>No Complaints Yet</h3>
            <p
              style={{
                color: "var(--color-slate)",
                margin: "8px auto 20px",
              }}
            >
              Submit your first campus report to get started.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("create")}
              className="btn btn-primary"
            >
              Submit Complaint
            </button>
          </div>
        ) : (
          <div className="recent-reports-panel">
            {complaints.slice(0, 3).map((item) => (
              <div key={item.complaintID} className="recent-report-row">
                <div className="recent-report-main">
                  <div className="recent-report-meta-top">
                    <span className="complaint-id">
                      {formatTicketId(item.complaintID)}
                    </span>
                    <span className="recent-report-category">
                      {item.complaintCategory}
                    </span>
                    <span style={{ color: "var(--color-muted)" }}>•</span>
                    <span className="recent-report-date">
                      {formatShortDate(item.complaintDate)}
                    </span>
                  </div>
                  <h3 className="recent-report-title">{item.complaintTitle}</h3>
                  <p className="recent-report-desc">
                    {item.complaintDescription}
                  </p>
                  {item.complaintStatus === "resolved" && !item.feedback && (
                    <div className="resolved-pill">
                      <span>⭐ Resolved!</span>
                      <button
                        type="button"
                        onClick={() => onNavigate("detail", item.complaintID)}
                        style={{
                          fontWeight: 700,
                          color: "#047857",
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                        }}
                      >
                        Give Feedback →
                      </button>
                    </div>
                  )}
                </div>

                <div className="recent-report-actions">
                  <StatusBadge status={item.complaintStatus} />
                  <button
                    type="button"
                    onClick={() => onNavigate("detail", item.complaintID)}
                    className="btn btn-secondary btn-sm"
                  >
                    Status Details →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Complaint Handling Workflow</h2>
            <p className="section-subtitle">
              From uploading evidence to resolution and service feedback
            </p>
          </div>
        </div>
        <div className="workflow-grid">
          {WORKFLOW_STEPS.map(([t, d], i) => (
            <div key={t} className="modern-card" style={{ padding: "24px" }}>
              <div className="step-circle">{i + 1}</div>
              <h4
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "18px",
                  marginBottom: "6px",
                }}
              >
                {t}
              </h4>
              <p style={{ fontSize: "13px", color: "var(--color-slate)" }}>
                {d}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
