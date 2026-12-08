"use client";

import React from "react";
import {
  formatShortDate,
  formatTicketId,
  STATUS_COLORS,
} from "@/lib/formatters";
import { CollapsibleSection } from "@/components/CollapsibleSection";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type Complaint,
  type ComplaintStatus,
} from "@/types/campuscare";

export function AdminDashboardTab({
  allComplaints,
  attentionList,
  dataLoading,
  totalCount,
  pendingCount,
  inProgressCount,
  resolvedCount,
  countStatus,
  onFilterByStatus,
  onViewAllComplaints,
  onOpenDetails,
}: {
  allComplaints: Complaint[];
  attentionList: Complaint[];
  dataLoading: boolean;
  totalCount: number;
  pendingCount: number;
  inProgressCount: number;
  resolvedCount: number;
  countStatus: (status: ComplaintStatus) => number;
  onFilterByStatus: (status: "all" | ComplaintStatus) => void;
  onViewAllComplaints: () => void;
  onOpenDetails: (complaint: Complaint) => void;
}) {
  return (
    <>
      <div className="admin-metrics">
        <button
          type="button"
          className="admin-metric"
          onClick={() => onFilterByStatus("all")}
        >
          <div className="admin-metric-top">
            <span className="admin-metric-label">Total complaints</span>
            <span className="admin-metric-icon">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M4 4h16l2 11v5H2v-5L4 4Z" />
              </svg>
            </span>
          </div>
          <span className="admin-metric-value">{totalCount}</span>
          <span className="admin-metric-note">All campus submissions</span>
        </button>

        <button
          type="button"
          className="admin-metric"
          onClick={() => onFilterByStatus("pending")}
        >
          <div className="admin-metric-top">
            <span className="admin-metric-label">Pending review</span>
            <span className="admin-metric-icon amber">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
          </div>
          <span className="admin-metric-value">{pendingCount}</span>
          <span className="admin-metric-note">
            Awaiting review &amp; assignment
          </span>
        </button>

        <button
          type="button"
          className="admin-metric"
          onClick={() => onFilterByStatus("in_progress")}
        >
          <div className="admin-metric-top">
            <span className="admin-metric-label">In progress</span>
            <span className="admin-metric-icon purple">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M3 12h4l3-8 4 16 3-8h4" />
              </svg>
            </span>
          </div>
          <span className="admin-metric-value">{inProgressCount}</span>
          <span className="admin-metric-note">Active staff resolution</span>
        </button>

        <button
          type="button"
          className="admin-metric"
          onClick={() => onFilterByStatus("resolved")}
        >
          <div className="admin-metric-top">
            <span className="admin-metric-label">Resolved</span>
            <span className="admin-metric-icon green">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="m8 12 3 3 5-6" />
              </svg>
            </span>
          </div>
          <span className="admin-metric-value">{resolvedCount}</span>
          <span className="admin-metric-note">
            {totalCount
              ? `${Math.round((resolvedCount / totalCount) * 100)}% of all complaints`
              : "No submissions yet"}
          </span>
        </button>
      </div>

      <div className="admin-two-col">
        <CollapsibleSection
          title="Recent complaints"
          subtitle="The latest submissions across campus"
          headerActions={
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onViewAllComplaints}
            >
              View all →
            </button>
          }
        >
          <div style={{ overflowX: "auto" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Complaint</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {allComplaints.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{
                        textAlign: "center",
                        padding: "32px 16px",
                        color: "#7A8499",
                      }}
                    >
                      {dataLoading
                        ? "Loading complaints..."
                        : "No complaints submitted yet."}
                    </td>
                  </tr>
                ) : (
                  allComplaints.slice(0, 5).map((c) => (
                    <tr key={c.complaintID}>
                      <td>
                        <strong style={{ display: "block", color: "#060817" }}>
                          {c.complaintTitle}
                        </strong>
                        <small style={{ color: "#7A8499" }}>
                          {formatTicketId(c.complaintID)} · {c.studentName}
                        </small>
                      </td>
                      <td>
                        <UrgencyBadge
                          complaintStatus={c.complaintStatus}
                          complaintDate={c.complaintDate}
                          staffID={c.staffID}
                        />
                      </td>
                      <td>
                        <StatusBadge status={c.complaintStatus} />
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: "5px 12px" }}
                          onClick={() => onOpenDetails(c)}
                        >
                          View →
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CollapsibleSection>

        <CollapsibleSection
          title="Needs your attention"
          subtitle="Highest urgency & oldest pending submissions first"
          badge={
            <span className="status-badge badge-pending">
              {pendingCount} pending
            </span>
          }
        >
          <div className="admin-attention-list">
            {attentionList.length === 0 ? (
              <p
                style={{
                  padding: "24px 0",
                  color: "#7A8499",
                  textAlign: "center",
                }}
              >
                All caught up — no complaints awaiting review.
              </p>
            ) : (
              attentionList.map((c) => (
                <article key={c.complaintID} className="admin-attention-item">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      flexWrap: "wrap",
                      fontSize: "12px",
                      color: "#7A8499",
                      marginBottom: "6px",
                    }}
                  >
                    <span>
                      {formatTicketId(c.complaintID)} ·{" "}
                      {formatShortDate(c.complaintDate)}
                    </span>
                    <UrgencyBadge
                      complaintStatus={c.complaintStatus}
                      complaintDate={c.complaintDate}
                      staffID={c.staffID}
                      showAge
                    />
                  </div>
                  <strong
                    style={{
                      display: "block",
                      color: "#060817",
                      marginBottom: "4px",
                    }}
                  >
                    {c.complaintTitle}
                  </strong>
                  <p
                    style={{
                      fontSize: "13px",
                      color: "#7A8499",
                      marginBottom: "10px",
                    }}
                  >
                    {c.complaintLocation}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenDetails(c)}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#16254F",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Review &amp; assign →
                  </button>
                </article>
              ))
            )}
          </div>
        </CollapsibleSection>
      </div>

      <CollapsibleSection
        title="Resolution pipeline"
        subtitle="Every complaint, from submission to solution"
        badge={
          <span style={{ fontSize: "13px", color: "#7A8499", fontWeight: 500 }}>
            {totalCount} total
          </span>
        }
        bodyStyle={{ padding: "26px" }}
      >
        <div>
          <div className="admin-segment-track">
            {COMPLAINT_STATUS_OPTIONS.map((st) => {
              const cnt = countStatus(st);
              const pct = totalCount ? (cnt / totalCount) * 100 : 0;
              return (
                <span
                  key={st}
                  style={{
                    width: `${pct}%`,
                    background: STATUS_COLORS[st],
                  }}
                />
              );
            })}
          </div>
          <div className="admin-legend">
            {COMPLAINT_STATUS_OPTIONS.map((st) => {
              const cnt = countStatus(st);
              const pct = totalCount ? Math.round((cnt / totalCount) * 100) : 0;
              return (
                <div key={st}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "12px",
                      color: "#7A8499",
                    }}
                  >
                    <span
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        background: STATUS_COLORS[st],
                      }}
                    />
                    {getStatusLabel(st)}
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "20px",
                      fontWeight: 700,
                      color: "#060817",
                      marginTop: "4px",
                    }}
                  >
                    {cnt}{" "}
                    <small style={{ fontSize: "12px", color: "#7A8499" }}>
                      · {pct}%
                    </small>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CollapsibleSection>
    </>
  );
}
