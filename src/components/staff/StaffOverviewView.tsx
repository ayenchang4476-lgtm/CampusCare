"use client";

import React, { useMemo } from "react";
import { formatShortDate, formatTicketId } from "@/lib/formatters";
import { getComplaintUrgency } from "@/lib/complaints/urgency";
import { CollapsibleSection } from "@/components/CollapsibleSection";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { AuthenticatedProfile, Complaint } from "@/types/campuscare";

export type StaffView =
  | "overview"
  | "assigned"
  | "detail"
  | "feedback"
  | "profile";

export function StaffOverviewView({
  activeStaff,
  staffComplaints,
  dataLoading,
  avgRating,
  feedbackCount,
  onNavigate,
}: {
  activeStaff: AuthenticatedProfile;
  staffComplaints: Complaint[];
  dataLoading: boolean;
  avgRating: string;
  feedbackCount: number;
  onNavigate: (view: StaffView, complaintId?: number) => void;
}) {
  const readyC = staffComplaints.filter(
    (c) => c.complaintStatus === "pending"
  ).length;
  const progressC = staffComplaints.filter(
    (c) => c.complaintStatus === "in_progress"
  ).length;
  const resolvedC = staffComplaints.filter(
    (c) => c.complaintStatus === "resolved"
  ).length;
  const urgentC = useMemo(
    () =>
      staffComplaints.filter((c) => {
        const u = getComplaintUrgency(c);
        return u.level === "critical" || u.level === "high";
      }).length,
    [staffComplaints]
  );
  const prioritizedComplaints = useMemo(
    () =>
      [...staffComplaints].sort(
        (a, b) =>
          getComplaintUrgency(b).weight - getComplaintUrgency(a).weight ||
          new Date(b.complaintDate).getTime() -
            new Date(a.complaintDate).getTime()
      ),
    [staffComplaints]
  );

  return (
    <div className="container">
      <section className="hero-card">
        <div style={{ maxWidth: "660px", position: "relative", zIndex: 2 }}>
          <div className="hero-tag">
            Staff Operations · {activeStaff.department || "General"}
          </div>
          <h1 className="hero-title">Welcome, {activeStaff.userName}</h1>
          <p className="hero-desc">
            Review complaints assigned by Admin, log on-site repair progress,
            upload resolution proof, and view student feedback.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              onClick={() => onNavigate("assigned")}
              className="btn-pill-arrow btn-light"
            >
              <span>View Assigned Queue</span>
              <span className="arrow-circle">→</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("feedback")}
              className="btn-pill-arrow btn-glass"
            >
              <span>Student Feedback</span>
              <span className="arrow-circle">↗</span>
            </button>
          </div>
        </div>
        <div className="hero-emblem" aria-hidden="true">
          <svg
            width="68"
            height="68"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        </div>
      </section>

      <section className="report-activity-section">
        <div className="report-activity-card">
          <div className="report-activity-header">
            <span>Assigned Workload Overview</span>
            <span className="live-pill">
              <span className="live-pill-dot" />
              {dataLoading
                ? "SYNCING..."
                : activeStaff.staffTitle || "STAFF"}
            </span>
          </div>
          <div className="activity-stats-grid">
            {[
              {
                n: staffComplaints.length,
                label: "Assigned Total",
                color: "var(--color-midnight)",
              },
              { n: readyC, label: "Pending Start", color: "#d97706" },
              { n: progressC, label: "In Progress", color: "#0284c7" },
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

      <div className="detail-grid" style={{ alignItems: "start" }}>
        <CollapsibleSection
          title="Recent Assigned Complaints"
          subtitle={`Tickets routed to ${activeStaff.userName} (ordered by urgency)`}
          badge={
            urgentC > 0 ? (
              <span className="urgency-badge urgency-high">
                <span className="urgency-bar" aria-hidden="true" />
                {urgentC} Urgent
              </span>
            ) : undefined
          }
          headerActions={
            <button
              type="button"
              onClick={() => onNavigate("assigned")}
              className="btn btn-outline btn-sm"
            >
              View All ({staffComplaints.length}) →
            </button>
          }
          className="modern-card"
          bodyStyle={{ paddingTop: "12px" }}
        >
          {dataLoading && staffComplaints.length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              Loading assigned complaints...
            </div>
          ) : staffComplaints.length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              No complaints assigned to {activeStaff.userName}.
            </div>
          ) : (
            <div className="recent-reports-panel">
              {prioritizedComplaints.slice(0, 4).map((item) => (
                <div key={item.complaintID} className="recent-report-row">
                  <div className="recent-report-main">
                    <div className="recent-report-meta-top">
                      <span className="complaint-id">
                        {formatTicketId(item.complaintID)}
                      </span>
                      <span className="recent-report-category">
                        {item.complaintCategory}
                      </span>
                      <span className="recent-report-date">
                        {formatShortDate(item.complaintDate)}
                      </span>
                    </div>
                    <h3 className="recent-report-title">
                      {item.complaintTitle}
                    </h3>
                    <p className="recent-report-desc">
                      {item.complaintLocation} · {item.studentName}
                    </p>
                  </div>
                  <div className="recent-report-actions">
                    <UrgencyBadge
                      complaintStatus={item.complaintStatus}
                      complaintDate={item.complaintDate}
                      staffID={item.staffID}
                      showAge
                    />
                    <StatusBadge status={item.complaintStatus} />
                    <button
                      type="button"
                      onClick={() => onNavigate("detail", item.complaintID)}
                      className="btn btn-secondary btn-sm"
                    >
                      Resolve / Update →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CollapsibleSection>

        <aside className="modern-card">
          <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "14px" }}>
            Staff Summary
          </h3>
          <div style={{ display: "grid", gap: "10px", fontSize: "13px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <span style={{ color: "var(--color-slate)" }}>Account</span>
              <strong>{activeStaff.userEmail}</strong>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <span style={{ color: "var(--color-slate)" }}>Title</span>
              <strong>{activeStaff.staffTitle || "Staff Member"}</strong>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <span style={{ color: "var(--color-slate)" }}>Department</span>
              <strong>{activeStaff.department || "Campus Operations"}</strong>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <span style={{ color: "var(--color-slate)" }}>Rating</span>
              <strong style={{ color: "#d97706" }}>
                ★ {avgRating} ({feedbackCount})
              </strong>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
