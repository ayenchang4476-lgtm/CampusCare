import type { DbComplaintStatus } from "@/types/campuscare";

export type ComplaintUrgencyLevel =
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "closed";

export const URGENCY_FILTER_OPTIONS: Array<{
  value: ComplaintUrgencyLevel;
  label: string;
}> = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
  { value: "closed", label: "Closed" },
];

export interface ComplaintUrgencyInfo {
  level: ComplaintUrgencyLevel;
  label: string;
  ageLabel: string;
  weight: number;
  badgeClass: string;
  accentColor: string;
  reason: string;
}

export function formatComplaintAge(
  isoDate: string,
  nowMs: number = Date.now()
): string {
  const createdMs = new Date(isoDate).getTime();
  if (Number.isNaN(createdMs)) return "Recent";
  const diffHours = Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60));
  if (diffHours < 1) return "< 1h";
  if (diffHours < 24) return `${Math.floor(diffHours)}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
}

/**
 * Deterministic SLA/age-based complaint urgency indicator.
 * Works directly with the existing `complaints` schema without requiring DB changes.
 */
export function getComplaintUrgency(
  complaint: {
    complaintStatus: DbComplaintStatus;
    complaintDate: string;
    staffID?: string | null;
  },
  nowMs: number = Date.now()
): ComplaintUrgencyInfo {
  const ageLabel = formatComplaintAge(complaint.complaintDate, nowMs);

  if (
    complaint.complaintStatus === "resolved" ||
    complaint.complaintStatus === "rejected"
  ) {
    return {
      level: "closed",
      label: "Closed",
      ageLabel,
      weight: 0,
      badgeClass: "urgency-badge urgency-closed",
      accentColor: "#94a3b8",
      reason: "Complaint is closed",
    };
  }

  const createdMs = new Date(complaint.complaintDate).getTime();
  const diffHours = Number.isNaN(createdMs)
    ? 0
    : Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60));
  const isUnassignedPending =
    complaint.complaintStatus === "pending" && !complaint.staffID;

  // Critical: Open >= 7 days OR unassigned pending >= 72 hours
  if (diffHours >= 168 || (isUnassignedPending && diffHours >= 72)) {
    return {
      level: "critical",
      label: "Critical",
      ageLabel,
      weight: 4,
      badgeClass: "urgency-badge urgency-critical",
      accentColor: "#dc2626",
      reason: isUnassignedPending
        ? `Unassigned pending for ${ageLabel}`
        : `Open for ${ageLabel} (SLA exceeded)`,
    };
  }

  // High: Open >= 3 days OR pending >= 24 hours
  if (
    diffHours >= 72 ||
    (complaint.complaintStatus === "pending" && diffHours >= 24)
  ) {
    return {
      level: "high",
      label: "High",
      ageLabel,
      weight: 3,
      badgeClass: "urgency-badge urgency-high",
      accentColor: "#ea580c",
      reason:
        complaint.complaintStatus === "pending"
          ? `Awaiting triage for ${ageLabel}`
          : `In progress for ${ageLabel}`,
    };
  }

  // Medium: Open >= 12 hours OR active in_progress
  if (diffHours >= 12 || complaint.complaintStatus === "in_progress") {
    return {
      level: "medium",
      label: "Medium",
      ageLabel,
      weight: 2,
      badgeClass: "urgency-badge urgency-medium",
      accentColor: "#d97706",
      reason: `Active ticket (${ageLabel} open)`,
    };
  }

  // Low: Newly submitted (< 12 hours)
  return {
    level: "low",
    label: "Low",
    ageLabel,
    weight: 1,
    badgeClass: "urgency-badge urgency-low",
    accentColor: "#0d9488",
    reason: `Submitted ${ageLabel} ago`,
  };
}
