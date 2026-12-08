"use client";

import React from "react";
import type { DbComplaintStatus } from "@/types/campuscare";
import { getComplaintUrgency } from "@/lib/complaints/urgency";

export function UrgencyBadge({
  complaintStatus,
  complaintDate,
  staffID,
  showAge = false,
}: {
  complaintStatus: DbComplaintStatus;
  complaintDate: string;
  staffID?: string | null;
  showAge?: boolean;
}) {
  const info = getComplaintUrgency({
    complaintStatus,
    complaintDate,
    staffID,
  });

  return (
    <span className={info.badgeClass} title={info.reason}>
      <span className="urgency-bar" aria-hidden="true" />
      <span>{info.label}</span>
      {showAge && info.level !== "closed" && (
        <span className="urgency-age">· {info.ageLabel}</span>
      )}
    </span>
  );
}
