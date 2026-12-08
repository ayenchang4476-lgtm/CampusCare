"use client";

import React from "react";
import { formatShortDate, formatTicketId } from "@/lib/formatters";
import {
  URGENCY_FILTER_OPTIONS,
  type ComplaintUrgencyLevel,
} from "@/lib/complaints/urgency";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type Complaint,
} from "@/types/campuscare";
import type { CategoryBreakdownItem } from "./types";

export function AdminComplaintsTab({
  searchInputRef,
  searchQuery,
  statusFilter,
  categoryFilter,
  urgencyFilter,
  sortOrder,
  staffFilterId,
  activeStaffFilterName,
  categoryBreakdown,
  paginatedRows,
  filteredTotal,
  currentPage,
  totalPages,
  dataLoading,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
  onUrgencyChange,
  onSortChange,
  onResetFilters,
  onClearStaffFilter,
  onPageChange,
  onOpenDetails,
}: {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  searchQuery: string;
  statusFilter: string;
  categoryFilter: string;
  urgencyFilter: "all" | ComplaintUrgencyLevel;
  sortOrder: "newest" | "oldest" | "title" | "urgency";
  staffFilterId: string | null;
  activeStaffFilterName: string | null;
  categoryBreakdown: CategoryBreakdownItem[];
  paginatedRows: Complaint[];
  filteredTotal: number;
  currentPage: number;
  totalPages: number;
  dataLoading: boolean;
  onSearchChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onCategoryChange: (val: string) => void;
  onUrgencyChange: (val: "all" | ComplaintUrgencyLevel) => void;
  onSortChange: (val: "newest" | "oldest" | "title" | "urgency") => void;
  onResetFilters: () => void;
  onClearStaffFilter: () => void;
  onPageChange: (nextPage: number) => void;
  onOpenDetails: (complaint: Complaint) => void;
}) {
  return (
    <div className="admin-panel">
      <div className="admin-filter-toolbar">
        <input
          ref={searchInputRef}
          type="search"
          className="form-control"
          style={{ flex: 1, minWidth: "220px" }}
          placeholder="Search title, #ID, student, location..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <select
          className="form-select"
          style={{ width: "auto" }}
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="all">All statuses</option>
          {COMPLAINT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {getStatusLabel(s)}
            </option>
          ))}
        </select>
        <select
          className="form-select"
          style={{ width: "auto" }}
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="all">All categories</option>
          {categoryBreakdown.map(({ category }) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          className="form-select"
          style={{ width: "auto" }}
          aria-label="Filter by urgency"
          value={urgencyFilter}
          onChange={(e) =>
            onUrgencyChange(e.target.value as "all" | ComplaintUrgencyLevel)
          }
        >
          <option value="all">All urgency</option>
          {URGENCY_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          className="form-select"
          style={{ width: "auto" }}
          value={sortOrder}
          onChange={(e) =>
            onSortChange(
              e.target.value as "newest" | "oldest" | "title" | "urgency"
            )
          }
        >
          <option value="newest">Newest first</option>
          <option value="urgency">Most urgent first</option>
          <option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option>
        </select>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onResetFilters}
        >
          Reset
        </button>
      </div>

      {staffFilterId && (
        <div
          style={{
            padding: "10px 24px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            borderBottom: "1px solid #E3E8EF",
            background: "#F4F6F9",
            fontSize: "13px",
            color: "#16254F",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "4px 12px",
              borderRadius: "99px",
              background: "#FFFFFF",
              border: "1px solid #CBD5E1",
              fontWeight: 600,
            }}
          >
            Filtered by staff: {activeStaffFilterName}
            <button
              type="button"
              aria-label="Clear staff filter"
              onClick={onClearStaffFilter}
              style={{
                border: "none",
                background: "transparent",
                cursor: "pointer",
                color: "#475569",
                fontWeight: 700,
                padding: "0 2px",
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </span>
        </div>
      )}

      <div style={{ overflowX: "auto" }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Complaint</th>
              <th>Category</th>
              <th>Submitted</th>
              <th>Urgency</th>
              <th>Status</th>
              <th>Assigned Staff</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  style={{ textAlign: "center", padding: "48px 20px" }}
                >
                  {dataLoading
                    ? "Loading complaints..."
                    : "No matching complaints found."}
                </td>
              </tr>
            ) : (
              paginatedRows.map((c) => (
                <tr key={c.complaintID}>
                  <td style={{ fontFamily: "monospace", color: "#7A8499" }}>
                    {formatTicketId(c.complaintID)}
                  </td>
                  <td>
                    <strong style={{ display: "block", color: "#060817" }}>
                      {c.complaintTitle}
                    </strong>
                    <small style={{ color: "#7A8499" }}>
                      {c.studentName} · {c.complaintLocation}
                    </small>
                  </td>
                  <td>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        background: "#F4F6F9",
                        padding: "4px 10px",
                        borderRadius: "99px",
                        color: "#16254F",
                      }}
                    >
                      {c.complaintCategory}
                    </span>
                  </td>
                  <td style={{ color: "#7A8499" }}>
                    {formatShortDate(c.complaintDate)}
                  </td>
                  <td>
                    <UrgencyBadge
                      complaintStatus={c.complaintStatus}
                      complaintDate={c.complaintDate}
                      staffID={c.staffID}
                      showAge
                    />
                  </td>
                  <td>
                    <StatusBadge status={c.complaintStatus} />
                  </td>
                  <td
                    style={{
                      color: c.staffName ? "#060817" : "#7A8499",
                      fontWeight: c.staffName ? 600 : 400,
                    }}
                  >
                    {c.staffName ?? "Unassigned"}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: "5px 14px" }}
                      onClick={() => onOpenDetails(c)}
                    >
                      Details →
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div
        style={{
          padding: "16px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          fontSize: "13px",
          color: "#7A8499",
          borderTop: "1px solid #E3E8EF",
        }}
      >
        <span>
          Showing {paginatedRows.length} of {filteredTotal} complaints
        </span>
        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          >
            Previous
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
