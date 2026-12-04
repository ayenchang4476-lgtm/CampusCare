"use client";

import React, { useMemo, useState } from "react";
import { formatShortDate, formatTicketId } from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type Complaint,
  type ComplaintStatus,
} from "@/types/campuscare";
import type { StudentView } from "./StudentHomeView";

type FilterOption = "all" | ComplaintStatus;

export function StudentHistoryView({
  complaints,
  dataLoading,
  onNavigate,
}: {
  complaints: Complaint[];
  dataLoading: boolean;
  onNavigate: (view: StudentView, complaintId?: number) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<FilterOption>("all");
  const [query, setQuery] = useState("");

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/[^0-9]/g, "");
    return complaints.filter((item) => {
      if (statusFilter !== "all" && item.complaintStatus !== statusFilter)
        return false;
      if (!q) return true;
      return (
        item.complaintTitle.toLowerCase().includes(q) ||
        item.complaintDescription.toLowerCase().includes(q) ||
        item.complaintCategory.toLowerCase().includes(q) ||
        item.complaintLocation.toLowerCase().includes(q) ||
        (digits.length > 0 && item.complaintID === Number(digits))
      );
    });
  }, [complaints, statusFilter, query]);

  return (
    <div className="container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Complaint History</h1>
          <p className="section-subtitle">
            Track status updates across all your submitted complaints
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("create")}
          className="btn-pill-arrow btn-primary"
        >
          <span>New Complaint</span>
          <span className="arrow-circle">→</span>
        </button>
      </div>

      <div className="toolbar-box">
        <div className="filter-tabs">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`filter-btn ${statusFilter === "all" ? "active" : ""}`}
          >
            All ({complaints.length})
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
        <input
          type="search"
          className="form-control"
          style={{ maxWidth: "320px", padding: "10px 16px" }}
          placeholder="Search title, location, or #ID..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {dataLoading && complaints.length === 0 ? (
        <div className="modern-card" style={{ textAlign: "center" }}>
          Loading your complaint history...
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="modern-card" style={{ textAlign: "center" }}>
          <h3>No Complaints Found</h3>
          <p style={{ color: "var(--color-slate)", marginTop: "6px" }}>
            Try another keyword or status filter.
          </p>
        </div>
      ) : (
        <div className="complaints-grid">
          {filteredHistory.map((item) => (
            <div key={item.complaintID} className="complaint-card">
              <div>
                <div className="complaint-card-header">
                  <span className="complaint-id">
                    {formatTicketId(item.complaintID)}
                  </span>
                  <StatusBadge status={item.complaintStatus} />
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
                  View Status →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
