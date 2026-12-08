"use client";

import React, { useState } from "react";

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  headerActions?: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  bodyStyle?: React.CSSProperties;
  children: React.ReactNode;
}

export function CollapsibleSection({
  title,
  subtitle,
  badge,
  headerActions,
  defaultOpen = true,
  className = "admin-panel",
  bodyStyle,
  children,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className={className}>
      <div className="admin-panel-head admin-collapsible-head">
        <button
          type="button"
          className="admin-collapse-trigger"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span
            className={`admin-chevron ${open ? "open" : ""}`}
            aria-hidden="true"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
          <div style={{ textAlign: "left", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h2>{title}</h2>
              {badge}
            </div>
            {subtitle && <p>{subtitle}</p>}
          </div>
        </button>

        {headerActions && (
          <div className="admin-panel-actions">{headerActions}</div>
        )}
      </div>

      {open && <div style={bodyStyle}>{children}</div>}
    </section>
  );
}
