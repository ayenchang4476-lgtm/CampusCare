"use client";

import React from "react";
import type { Complaint, StaffAccountOption } from "@/types/campuscare";

export function AdminStaffTab({
  staffAccounts,
  allComplaints,
  onViewStaffComplaints,
}: {
  staffAccounts: StaffAccountOption[];
  allComplaints: Complaint[];
  onViewStaffComplaints: (staffId: string) => void;
}) {
  return (
    <div className="admin-staff-grid">
      {staffAccounts.length === 0 ? (
        <div
          className="admin-panel"
          style={{ padding: "36px", textAlign: "center" }}
        >
          No Staff profiles found in Supabase.
        </div>
      ) : (
        staffAccounts.map((person) => {
          const activeWorkload = allComplaints.filter(
            (c) =>
              c.staffID === person.id &&
              c.complaintStatus !== "resolved" &&
              c.complaintStatus !== "rejected"
          ).length;
          const resolvedWorkload = allComplaints.filter(
            (c) =>
              c.staffID === person.id && c.complaintStatus === "resolved"
          ).length;
          const initials = person.fullName
            .split(" ")
            .filter(Boolean)
            .map((p) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <article key={person.id} className="admin-staff-card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  marginBottom: "18px",
                  paddingBottom: "18px",
                  borderBottom: "1px solid #E3E8EF",
                }}
              >
                <div className="admin-avatar">{initials || "ST"}</div>
                <div style={{ minWidth: 0 }}>
                  <h2
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "18px",
                      color: "#060817",
                    }}
                  >
                    {person.fullName}
                  </h2>
                  <p style={{ fontSize: "13px", color: "#7A8499" }}>
                    {person.staffTitle ?? "Staff Member"}
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "8px",
                  fontSize: "13px",
                  marginBottom: "10px",
                }}
              >
                <span style={{ color: "#7A8499" }}>Department</span>
                <strong style={{ color: "#060817" }}>
                  {person.department ?? "Operations"}
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "8px",
                  fontSize: "13px",
                  marginBottom: "10px",
                }}
              >
                <span style={{ color: "#7A8499" }}>Active workload</span>
                <strong style={{ color: "#060817" }}>
                  {activeWorkload} complaints
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "8px",
                  fontSize: "13px",
                  marginBottom: "18px",
                }}
              >
                <span style={{ color: "#7A8499" }}>Resolved</span>
                <strong style={{ color: "#16a34a" }}>{resolvedWorkload}</strong>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ width: "100%" }}
                onClick={() => onViewStaffComplaints(person.id)}
              >
                View assigned complaints →
              </button>
            </article>
          );
        })
      )}
    </div>
  );
}
