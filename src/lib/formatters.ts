import {
  getStatusLabel,
  type Complaint,
  type DbComplaintStatus,
} from "@/types/campuscare";

export const STATUS_COLORS: Record<DbComplaintStatus, string> = {
  pending: "#f59e0b",
  in_progress: "#0284c7",
  resolved: "#10b981",
  rejected: "#dc2626",
};

export function formatTicketId(id: number): string {
  return `#CMP-${String(id).padStart(4, "0")}`;
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatLongDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function escapeCsvCell(val: unknown): string {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r\n]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildComplaintsCsv(rows: Complaint[]): string {
  const headers = [
    "ID",
    "Student",
    "Student ID",
    "Title",
    "Category",
    "Location",
    "Description",
    "Date",
    "Status",
    "Assigned Staff",
  ];

  return [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) =>
      [
        formatTicketId(r.complaintID),
        r.studentName,
        r.studentNim ?? "",
        r.complaintTitle,
        r.complaintCategory,
        r.complaintLocation,
        r.complaintDescription,
        r.complaintDate,
        getStatusLabel(r.complaintStatus),
        r.staffName ?? "Unassigned",
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ].join("\r\n");
}

export function downloadCsv(csv: string, filename: string): void {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
