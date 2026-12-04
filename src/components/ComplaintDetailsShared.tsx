"use client";

import React from "react";
import { formatShortDate } from "@/lib/formatters";
import {
  getStatusLabel,
  type ComplaintStatus,
  type ComplaintUpdate,
  type Evidence,
} from "@/types/campuscare";

function getSafeEvidenceUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function EvidenceGallery({
  evidences,
  onPreviewImage,
  emptyText = "No evidence attached.",
}: {
  evidences: Evidence[];
  onPreviewImage?: (url: string) => void;
  emptyText?: string;
}) {
  if (!evidences.length) {
    return (
      <p style={{ fontSize: "13px", color: "var(--color-slate)" }}>
        {emptyText}
      </p>
    );
  }

  return (
    <>
      {evidences.map((ev) => {
        const safeUrl = getSafeEvidenceUrl(ev.signedUrl);
        const badgeLabel =
          ev.evidenceType === "resolution"
            ? "Resolution Proof"
            : "Complaint Proof";

        return (
          <div key={ev.evidenceID} className="evidence-card">
            {safeUrl ? (
              ev.isPdf ? (
                <div className="pdf-preview-box">
                  <strong style={{ fontSize: "14px" }}>PDF Document</strong>
                  <span style={{ fontSize: "12px", color: "var(--color-slate)" }}>
                    {ev.evidenceName}
                  </span>
                </div>
              ) : (
                <img
                  src={safeUrl}
                  alt={ev.evidenceName}
                  style={onPreviewImage ? { cursor: "zoom-in" } : undefined}
                  onClick={() => {
                    if (onPreviewImage && safeUrl) {
                      onPreviewImage(safeUrl);
                    }
                  }}
                />
              )
            ) : (
              <div className="pdf-preview-box">
                <span style={{ fontSize: "12.5px", color: "var(--color-slate)" }}>
                  Signed preview unavailable
                </span>
              </div>
            )}

            <div className="evidence-meta">
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {ev.evidenceName}
                </div>
                <div style={{ fontSize: "11px", color: "var(--color-slate)" }}>
                  {badgeLabel} · {formatShortDate(ev.evidenceDate)}
                </div>
              </div>
              <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                {onPreviewImage && safeUrl && !ev.isPdf && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: "4px 10px", fontSize: "11px" }}
                    onClick={() => onPreviewImage(safeUrl)}
                  >
                    Preview
                  </button>
                )}
                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: "4px 10px", fontSize: "11px" }}
                  >
                    Open →
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

function formatUpdateStatus(status: string | null): string {
  if (!status) return "";
  const normalized = status.trim().toLowerCase() as ComplaintStatus;
  if (
    normalized === "pending" ||
    normalized === "in_progress" ||
    normalized === "resolved" ||
    normalized === "rejected"
  ) {
    return getStatusLabel(normalized);
  }
  return status;
}

export function ComplaintUpdatesList({
  updates,
}: {
  updates: ComplaintUpdate[];
}) {
  if (!updates.length) {
    return (
      <p style={{ fontSize: "13px", color: "var(--color-slate)", marginTop: "8px" }}>
        No status updates or progress notes recorded yet.
      </p>
    );
  }

  return (
    <div className="updates-timeline">
      {updates.map((upd) => (
        <div key={upd.update_id} className="update-entry">
          <div className="update-entry-meta">
            <span>{upd.updatedByName ?? "CampusCare System"}</span>
            <span>{formatShortDate(upd.created_at)}</span>
          </div>
          {(upd.old_status || upd.new_status) && (
            <div style={{ fontWeight: 700, marginBottom: upd.progress_note ? "4px" : 0 }}>
              Status changed:{" "}
              {upd.old_status ? formatUpdateStatus(upd.old_status) : "—"} →{" "}
              {upd.new_status ? formatUpdateStatus(upd.new_status) : "—"}
            </div>
          )}
          {upd.progress_note && (
            <div style={{ color: "var(--color-midnight)", lineHeight: 1.5 }}>
              {upd.progress_note}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
