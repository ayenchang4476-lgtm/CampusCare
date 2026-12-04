"use client";

import React from "react";

export function AdminTopbar({
  title,
  dataLoading,
  storageMode,
  onSearchClick,
  onLogout,
}: {
  title: string;
  dataLoading: boolean;
  storageMode: "supabase" | "demo";
  onSearchClick: () => void;
  onLogout: () => Promise<void> | void;
}) {
  return (
    <header className="admin-topbar">
      <div className="admin-breadcrumb">
        <span>Workspace</span> / <b>{title}</b>
      </div>
      <div className="admin-header-tools">
        <button
          type="button"
          className="admin-search-btn"
          onClick={onSearchClick}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          Search complaints <kbd>/</kbd>
        </button>
        <span className="admin-status-pill">
          <span className="admin-status-dot" />
          {dataLoading
            ? "Syncing..."
            : storageMode === "supabase"
            ? "Supabase Live"
            : "Supabase Offline"}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onLogout}
        >
          Logout
        </button>
      </div>
    </header>
  );
}
