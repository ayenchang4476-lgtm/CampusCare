"use client";

import React, { useMemo, useState } from "react";
import { formatShortDate, formatTicketId } from "@/lib/formatters";
import {
  getComplaintUrgency,
  URGENCY_FILTER_OPTIONS,
  type ComplaintUrgencyLevel,
} from "@/lib/complaints/urgency";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type AuthenticatedProfile,
  type Complaint,
  type ComplaintStatus,
} from "@/types/campuscare";
import type { StaffView } from "./StaffOverviewView";

type FilterOpt = "all" | ComplaintStatus;

export function StaffAssignedView({
  activeStaff,
  staffComplaints,
  dataLoading,
  onNavigate,
}: {
  activeStaff: AuthenticatedProfile;
  staffComplaints: Complaint[];
  dataLoading: boolean;
  onNavigate: (view: StaffView, complaintId?: number) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<FilterOpt>("all");
  const [urgencyFilter, setUrgencyFilter] = useState<
    "all" | ComplaintUrgencyLevel
  >("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staffComplaints
      .filter((c) => {
        if (statusFilter !== "all" && c.complaintStatus !== statusFilter)
          return false;
        if (
          urgencyFilter !== "all" &&
          getComplaintUrgency(c).level !== urgencyFilter
        ) {
          return false;
        }
        if (!q) return true;
        return [
          formatTicketId(c.complaintID),
          c.complaintTitle,
          c.complaintDescription,
          c.complaintLocation,
          c.complaintCategory,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort(
        (a, b) =>
          getComplaintUrgency(b).weight - getComplaintUrgency(a).weight ||
          new Date(b.complaintDate).getTime() -
            new Date(a.complaintDate).getTime()
      );
  }, [staffComplaints, statusFilter, urgencyFilter, query]);

  return (
    <div className="container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Assigned Complaints</h1>
          <p className="section-subtitle">
            Tasks assigned to {activeStaff.userName}
          </p>
        </div>
      </div>

      <div className="toolbar-box">
        <div className="filter-tabs">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`filter-btn ${statusFilter === "all" ? "active" : ""}`}
          >
            All ({staffComplaints.length})
          </button>
          {COMPLAINT_STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`filter-btn ${statusFilter === st ? "active" : ""}`}
            >
              {getStatusLabel(st)}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <select
            aria-label="Filter by urgency"
            className="form-select"
            style={{ width: "auto", minWidth: "150px", padding: "10px 14px" }}
            value={urgencyFilter}
            onChange={(e) =>
              setUrgencyFilter(e.target.value as "all" | ComplaintUrgencyLevel)
            }
          >
            <option value="all">All Urgency</option>
            {URGENCY_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            type="search"
            className="form-control"
            style={{ maxWidth: "320px", padding: "10px 16px" }}
            placeholder="Search assigned tickets..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {dataLoading && staffComplaints.length === 0 ? (
        <div className="modern-card" style={{ textAlign: "center" }}>
          Loading assigned complaints...
        </div>
      ) : filtered.length === 0 ? (
        <div className="modern-card" style={{ textAlign: "center" }}>
          No assigned complaints match your filter.
        </div>
      ) : (
        <div className="complaints-grid">
          {filtered.map((item) => (
            <div key={item.complaintID} className="complaint-card">
              <div>
                <div className="complaint-card-header">
                  <span className="complaint-id">
                    {formatTicketId(item.complaintID)}
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                    <UrgencyBadge
                      complaintStatus={item.complaintStatus}
                      complaintDate={item.complaintDate}
                      staffID={item.staffID}
                      showAge
                    />
                    <StatusBadge status={item.complaintStatus} />
                  </div>
                </div>
                <span className="eyebrow-label">
                  {item.complaintCategory} · {item.complaintLocation}
                </span>
                <h3 className="complaint-card-title">{item.complaintTitle}</h3>
                <p className="complaint-card-desc">
                  {item.complaintDescription}
                </p>
              </div>
              <div className="complaint-card-meta">
                <span>{formatShortDate(item.complaintDate)}</span>
                <button
                  type="button"
                  onClick={() => onNavigate("detail", item.complaintID)}
                  className="btn btn-primary btn-sm"
                >
                  Open &amp; Update →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
