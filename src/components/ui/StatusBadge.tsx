"use client";

import React from "react";
import type { DbComplaintStatus } from "@/types/campuscare";

const STATUS_BADGE_MAP: Record<
  DbComplaintStatus,
  { cls: string; text: string; largeText?: string }
> = {
  pending: {
    cls: "badge-pending",
    text: "Pending",
    largeText: "Pending Review",
  },
  in_progress: {
    cls: "badge-in-progress",
    text: "In Progress",
  },
  resolved: { cls: "badge-resolved", text: "Resolved" },
  rejected: { cls: "badge-rejected", text: "Rejected" },
};

export function StatusBadge({
  status,
  large = false,
}: {
  status: DbComplaintStatus;
  large?: boolean;
}) {
  const cfg = STATUS_BADGE_MAP[status] ?? STATUS_BADGE_MAP.pending;
  return (
    <span
      className={`status-badge ${cfg.cls}`}
      style={large ? { fontSize: "14px", padding: "8px 20px" } : undefined}
    >
      <span className="status-dot" />
      {large && cfg.largeText ? cfg.largeText : cfg.text}
    </span>
  );
}
