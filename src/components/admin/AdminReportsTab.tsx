"use client";

import React from "react";
import { STATUS_COLORS } from "@/lib/formatters";
import {
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type ComplaintStatus,
} from "@/types/campuscare";
import type {
  CategoryBreakdownItem,
  LocationBreakdownItem,
  MostReportedSummary,
} from "./types";

export function AdminReportsTab({
  totalCount,
  pendingCount,
  resolvedCount,
  rejectedCount,
  unassignedCount,
  mostReported,
  categoryBreakdown,
  locationBreakdown,
  countStatus,
}: {
  totalCount: number;
  pendingCount: number;
  resolvedCount: number;
  rejectedCount: number;
  unassignedCount: number;
  mostReported: MostReportedSummary;
  categoryBreakdown: CategoryBreakdownItem[];
  locationBreakdown: LocationBreakdownItem[];
  countStatus: (status: ComplaintStatus) => number;
}) {
  return (
    <>
      <div className="admin-metrics">
        <div className="admin-metric">
          <div className="admin-metric-top">
            <span className="admin-metric-label">Total complaints</span>
          </div>
          <span className="admin-metric-value">{totalCount}</span>
          <span className="admin-metric-note">
            {rejectedCount} rejected · {pendingCount} pending
          </span>
        </div>
        <div className="admin-metric">
          <div className="admin-metric-top">
            <span className="admin-metric-label">Resolution rate</span>
          </div>
          <span className="admin-metric-value">
            {totalCount ? `${Math.round((resolvedCount / totalCount) * 100)}%` : "0%"}
          </span>
          <span className="admin-metric-note">
            {resolvedCount} resolved complaints
          </span>
        </div>
        <div className="admin-metric">
          <div className="admin-metric-top">
            <span className="admin-metric-label">Most reported</span>
          </div>
          <span className="admin-metric-value" style={{ fontSize: "22px" }}>
            {mostReported.label}
          </span>
          <span className="admin-metric-note">{mostReported.note}</span>
        </div>
        <div className="admin-metric">
          <div className="admin-metric-top">
            <span className="admin-metric-label">Unassigned</span>
          </div>
          <span className="admin-metric-value">{unassignedCount}</span>
          <span className="admin-metric-note">
            Open complaints without an owner
          </span>
        </div>
      </div>

      <div className="admin-two-col equal">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <h2>Status distribution</h2>
              <p>Share of all submitted complaints</p>
            </div>
          </div>
          <div style={{ padding: "24px" }}>
            {COMPLAINT_STATUS_OPTIONS.map((st) => {
              const cnt = countStatus(st);
              const pct = totalCount ? Math.round((cnt / totalCount) * 100) : 0;
              return (
                <div key={st} style={{ marginBottom: "18px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "8px",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ color: "#7A8499" }}>
                      {getStatusLabel(st)}
                    </span>
                    <strong>
                      {cnt} · {pct}%
                    </strong>
                  </div>
                  <div
                    style={{
                      height: "10px",
                      background: "#F4F6F9",
                      borderRadius: "99px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: STATUS_COLORS[st],
                        borderRadius: "99px",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <h2>Category &amp; Location summary</h2>
              <p>Where campus support is needed most</p>
            </div>
          </div>
          <div style={{ padding: "24px" }}>
            {categoryBreakdown.map(({ category, count }) => {
              const pct = totalCount
                ? Math.round((count / totalCount) * 100)
                : 0;
              return (
                <div key={category} style={{ marginBottom: "16px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "8px",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ color: "#7A8499" }}>{category}</span>
                    <strong>
                      {count} · {pct}%
                    </strong>
                  </div>
                  <div
                    style={{
                      height: "10px",
                      background: "#F4F6F9",
                      borderRadius: "99px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: "#667D9D",
                        borderRadius: "99px",
                      }}
                    />
                  </div>
                </div>
              );
            })}

            {locationBreakdown.length > 0 && (
              <div
                style={{
                  marginTop: "22px",
                  paddingTop: "16px",
                  borderTop: "1px solid #E3E8EF",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "#7A8499",
                    marginBottom: "10px",
                  }}
                >
                  Top Locations
                </div>
                {locationBreakdown.map(({ location, count }) => (
                  <div
                    key={location}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "8px",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ color: "#060817" }}>{location}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
