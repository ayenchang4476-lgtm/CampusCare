"use client";

import React from "react";
import Link from "next/link";
import type { ProfileRecord } from "@/types/campuscare";

interface AdminPreviewBarProps {
  portalType: "student" | "staff";
  profiles: ProfileRecord[];
  selectedUserId: string | null;
  onSelectUser: (userId: string) => void;
  adminName: string;
}

export function AdminPreviewBar({
  portalType,
  profiles,
  selectedUserId,
  onSelectUser,
  adminName,
}: AdminPreviewBarProps) {
  const roleLabel = portalType === "student" ? "Student" : "Staff";
  const otherPortalPath = portalType === "student" ? "/staff" : "/student";
  const otherPortalLabel =
    portalType === "student" ? "Switch to Staff Preview" : "Switch to Student Preview";

  return (
    <div
      role="region"
      aria-label="Admin Preview Mode"
      style={{
        background: "linear-gradient(90deg, #060817 0%, #16254F 100%)",
        color: "#FFFFFF",
        borderBottom: "1px solid rgba(172, 187, 198, 0.25)",
        padding: "10px 24px",
        marginBottom: "16px",
        fontSize: "13px",
      }}
    >
      <div
        className="container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              borderRadius: "999px",
              background: "rgba(245, 158, 11, 0.18)",
              border: "1px solid rgba(245, 158, 11, 0.45)",
              color: "#FDE68A",
              fontWeight: 700,
              fontSize: "11.5px",
              letterSpacing: "0.02em",
            }}
          >
            <span
              style={{
                width: "7px",
                height: "7px",
                borderRadius: "50%",
                background: "#F59E0B",
              }}
            />
            ADMIN PREVIEW · READ-ONLY
          </span>

          <span style={{ color: "#ACBBC6" }}>
            Signed in as <strong style={{ color: "#FFFFFF" }}>{adminName}</strong>
          </span>

          <label
            htmlFor="admin-preview-user-select"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              color: "#ECECEC",
            }}
          >
            <span>Viewing {roleLabel}:</span>
            {profiles.length > 0 ? (
              <select
                id="admin-preview-user-select"
                value={selectedUserId ?? ""}
                onChange={(e) => onSelectUser(e.target.value)}
                style={{
                  background: "rgba(255, 255, 255, 0.12)",
                  color: "#FFFFFF",
                  border: "1px solid rgba(172, 187, 198, 0.4)",
                  borderRadius: "8px",
                  padding: "5px 10px",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                  maxWidth: "240px",
                }}
              >
                {profiles.map((p) => {
                  const detail =
                    portalType === "student"
                      ? p.student_nim
                        ? ` (${p.student_nim})`
                        : ""
                      : p.department
                      ? ` (${p.department})`
                      : "";
                  return (
                    <option
                      key={p.id}
                      value={p.id}
                      style={{ color: "#060817", background: "#FFFFFF" }}
                    >
                      {(p.full_name?.trim() || `Unnamed ${roleLabel}`) + detail}
                    </option>
                  );
                })}
              </select>
            ) : (
              <span style={{ color: "#FDE68A", fontWeight: 600 }}>
                No {roleLabel.toLowerCase()} profiles found yet
              </span>
            )}
          </label>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <Link
            href={otherPortalPath}
            style={{
              color: "#ECECEC",
              background: "rgba(255, 255, 255, 0.1)",
              border: "1px solid rgba(172, 187, 198, 0.35)",
              borderRadius: "999px",
              padding: "5px 12px",
              fontSize: "12px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            {otherPortalLabel}
          </Link>
          <Link
            href="/admin"
            style={{
              color: "#060817",
              background: "#FFFFFF",
              borderRadius: "999px",
              padding: "5px 14px",
              fontSize: "12px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            ← Back to Admin Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
