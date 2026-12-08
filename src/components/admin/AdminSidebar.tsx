"use client";

import React from "react";
import Link from "next/link";
import type { AuthenticatedProfile } from "@/types/campuscare";
import type { AdminPageTab } from "./types";

export function AdminSidebar({
  tab,
  collapsed,
  pendingCount,
  currentUser,
  adminInitials,
  onSelectTab,
  onToggleCollapsed,
}: {
  tab: AdminPageTab;
  collapsed: boolean;
  pendingCount: number;
  currentUser: AuthenticatedProfile;
  adminInitials: string;
  onSelectTab: (tab: AdminPageTab) => void;
  onToggleCollapsed: () => void;
}) {
  return (
    <aside className="admin-sidebar" aria-label="Admin navigation">
      <div className="admin-brand">
        <span className="admin-brand-mark">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3a9 9 0 1 0 9 9c0-1-.2-2-.5-2.9-.5 1.8-2.2 3.2-4.2 3.2-2.4 0-4.3-1.9-4.3-4.3 0-2 1.4-3.7 3.2-4.2C14 3.2 13 3 12 3z" />
          </svg>
        </span>
        <div className="admin-brand-text">
          <div className="admin-brand-name">CampusCare</div>
          <small>Admin Portal</small>
        </div>
      </div>

      <div className="admin-nav-label">Workspace</div>
      <nav className="admin-nav">
        <button
          type="button"
          className={`admin-nav-btn ${tab === "dashboard" ? "active" : ""}`}
          onClick={() => onSelectTab("dashboard")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <span className="admin-nav-text">Dashboard</span>
        </button>

        <button
          type="button"
          className={`admin-nav-btn ${tab === "complaints" ? "active" : ""}`}
          onClick={() => onSelectTab("complaints")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M4 4h16l2 11v5H2v-5L4 4Z" />
            <path d="M2 15h6l2 3h4l2-3h6M8 8h8M8 11h6" />
          </svg>
          <span className="admin-nav-text">Complaints</span>
          {pendingCount > 0 && (
            <span className="admin-nav-count">{pendingCount}</span>
          )}
        </button>

        <button
          type="button"
          className={`admin-nav-btn ${tab === "staff" ? "active" : ""}`}
          onClick={() => onSelectTab("staff")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87" />
            <circle cx="9" cy="7" r="4" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span className="admin-nav-text">Staff</span>
        </button>

        <button
          type="button"
          className={`admin-nav-btn ${tab === "catalog" ? "active" : ""}`}
          onClick={() => onSelectTab("catalog")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
          <span className="admin-nav-text">Categories &amp; Locations</span>
        </button>

        <button
          type="button"
          className={`admin-nav-btn ${tab === "reports" ? "active" : ""}`}
          onClick={() => onSelectTab("reports")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M3 3v18h18M7 16v-5M12 16V6M17 16V9" />
          </svg>
          <span className="admin-nav-text">Reports</span>
        </button>

        <button
          type="button"
          className={`admin-nav-btn ${tab === "profile" ? "active" : ""}`}
          onClick={() => onSelectTab("profile")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20a8 8 0 0 1 16 0" />
          </svg>
          <span className="admin-nav-text">Profile &amp; Users</span>
        </button>
      </nav>

      <div className="admin-sidebar-bottom">
        <div className="admin-nav-label" style={{ paddingLeft: "4px", marginBottom: "6px" }}>
          Portal Preview
        </div>
        <div style={{ display: "grid", gap: "6px", marginBottom: "14px" }}>
          <Link
            href="/student"
            className="admin-nav-btn"
            style={{ textDecoration: "none" }}
            title="Preview Student Portal (Read-Only)"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
            <span className="admin-nav-text">Preview Student</span>
          </Link>
          <Link
            href="/staff"
            className="admin-nav-btn"
            style={{ textDecoration: "none" }}
            title="Preview Staff Portal (Read-Only)"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
            <span className="admin-nav-text">Preview Staff</span>
          </Link>
        </div>

        <div className="admin-sidebar-note">
          <strong>A better campus, together.</strong>
          <p>
            Review student reports, assign staff owners via RPC, and manage
            campus categories &amp; locations.
          </p>
        </div>

        <div className="admin-profile">
          <div className="admin-avatar">{adminInitials}</div>
          <div className="admin-profile-text">
            <strong>{currentUser.userName}</strong>
            <small>{currentUser.userEmail}</small>
          </div>
          <button
            type="button"
            className="admin-collapse-btn"
            onClick={onToggleCollapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d={collapsed ? "M9 18l6-6-6-6" : "M15 18l-6-6 6-6"} />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
