"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  Complaint,
  ComplaintStatus,
  formatShortDate,
  formatTicketId,
  StatusBadge,
  useCampusCare,
} from "@/store";

type AdminPageTab = "dashboard" | "complaints" | "staff" | "reports";

const PAGE_SIZE = 8;

const STATUS_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  Pending: ["Pending", "Verified"],
  Verified: ["Verified", "Pending", "In Progress"],
  "In Progress": ["In Progress", "Verified", "Resolved"],
  Resolved: ["Resolved", "Verified"],
};

const PAGE_META: Record<
  AdminPageTab,
  { eyebrow: string; title: string; description: string }
> = {
  dashboard: {
    eyebrow: "Campus overview",
    title: "Admin Dashboard",
    description: "A clearer view of what your campus needs.",
  },
  complaints: {
    eyebrow: "Complaint management",
    title: "Complaints",
    description: "Review submissions, assign ownership, and move things forward.",
  },
  staff: {
    eyebrow: "Your campus team",
    title: "Staff Management",
    description: "A balanced workload starts with a clear view of your team.",
  },
  reports: {
    eyebrow: "Insights & outcomes",
    title: "Reports",
    description:
      "Understand the volume, progress, and resolution of campus concerns.",
  },
};

export default function AdminPortalPage() {
  const {
    isReady,
    storageMode,
    allComplaints,
    staffAccounts,
    flash,
    clearFlash,
    adminUpdateComplaint,
    submitComplaintAsAdmin,
  } = useCampusCare();

  const [tab, setTab] = useState<AdminPageTab>("dashboard");
  const [collapsed, setCollapsed] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [staffFilterId, setStaffFilterId] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "title">(
    "newest"
  );
  const [pageNumber, setPageNumber] = useState(1);

  // Detail/Assign Modal
  const [editingComplaint, setEditingComplaint] = useState<Complaint | null>(
    null
  );
  const [editStaffId, setEditStaffId] = useState<string>("");
  const [editStatus, setEditStatus] = useState<ComplaintStatus>("Pending");
  const [modalError, setModalError] = useState("");

  // New Complaint Modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentNim, setNewStudentNim] = useState("");
  const [newCategory, setNewCategory] = useState<string>(
    COMPLAINT_CATEGORIES[0]
  );
  const [newLocation, setNewLocation] = useState("");
  const [newDesc, setNewDesc] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing = target?.closest(
        "input, textarea, select, [contenteditable]"
      );
      if (
        e.key === "/" &&
        !isEditing &&
        !editingComplaint &&
        !showNewModal &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        e.preventDefault();
        setTab("complaints");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingComplaint, showNewModal]);

  const countStatus = (s: ComplaintStatus) =>
    allComplaints.filter((c) => c.complaintStatus === s).length;

  const totalCount = allComplaints.length;
  const pendingCount = countStatus("Pending");
  const verifiedCount = countStatus("Verified");
  const inProgressCount = countStatus("In Progress");
  const resolvedCount = countStatus("Resolved");
  const activeWorkCount = verifiedCount + inProgressCount;
  const unassignedCount = allComplaints.filter(
    (c) => !c.staffID && c.complaintStatus !== "Resolved"
  ).length;

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = allComplaints.filter((c) => {
      const ticket = formatTicketId(c.complaintID).toLowerCase();
      const text = [
        ticket,
        String(c.complaintID),
        c.complaintTitle,
        c.studentName,
        c.studentNim,
        c.complaintLocation,
        c.complaintDescription,
        c.complaintCategory,
        c.staffName,
      ]
        .join(" ")
        .toLowerCase();

      const statusMatch =
        statusFilter === "all" ||
        (statusFilter === "active"
          ? c.complaintStatus === "Verified" ||
            c.complaintStatus === "In Progress"
          : c.complaintStatus === statusFilter);

      const categoryMatch =
        categoryFilter === "all" || c.complaintCategory === categoryFilter;
      const staffMatch = !staffFilterId || c.staffID === staffFilterId;

      return text.includes(q) && statusMatch && categoryMatch && staffMatch;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === "title") {
        return a.complaintTitle.localeCompare(b.complaintTitle);
      }
      const order =
        new Date(a.complaintDate).getTime() -
        new Date(b.complaintDate).getTime();
      return sortOrder === "oldest" ? order : -order;
    });
  }, [
    allComplaints,
    searchQuery,
    statusFilter,
    categoryFilter,
    staffFilterId,
    sortOrder,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredComplaints.length / PAGE_SIZE)
  );
  const currentPage = Math.min(pageNumber, totalPages);
  const paginatedRows = filteredComplaints.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const attentionList = useMemo(() => {
    return allComplaints
      .filter((c) => c.complaintStatus === "Pending")
      .sort(
        (a, b) =>
          new Date(a.complaintDate).getTime() -
          new Date(b.complaintDate).getTime()
      )
      .slice(0, 4);
  }, [allComplaints]);

  const categoryBreakdown = useMemo(() => {
    const categories = Array.from(
      new Set([
        ...COMPLAINT_CATEGORIES,
        ...allComplaints.map((c) => c.complaintCategory),
      ])
    );
    return categories
      .map((cat) => ({
        category: cat,
        count: allComplaints.filter((c) => c.complaintCategory === cat).length,
      }))
      .sort((a, b) => b.count - a.count);
  }, [allComplaints]);

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setStaffFilterId(null);
    setSortOrder("newest");
    setPageNumber(1);
  };

  const openDetails = (c: Complaint) => {
    setEditingComplaint(c);
    setEditStaffId(c.staffID ? String(c.staffID) : "");
    setEditStatus(c.complaintStatus);
    setModalError("");
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComplaint) return;

    const res = await adminUpdateComplaint({
      complaintID: editingComplaint.complaintID,
      complaintStatus: editStatus,
      staffID: editStaffId ? Number(editStaffId) : null,
    });

    if (!res.ok) {
      setModalError(res.error ?? "Unable to update complaint.");
      return;
    }

    setEditingComplaint(null);
  };

  const handleCreateAdminComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitComplaintAsAdmin({
      studentName: newStudentName,
      studentNim: newStudentNim,
      complaintCategory: newCategory,
      complaintLocation: newLocation,
      complaintTitle: newTitle,
      complaintDescription: newDesc,
    });

    setShowNewModal(false);
    setNewTitle("");
    setNewStudentName("");
    setNewStudentNim("");
    setNewLocation("");
    setNewDesc("");
    setTab("complaints");
  };

  const handleExportCSV = () => {
    const rows = tab === "complaints" ? filteredComplaints : allComplaints;
    if (rows.length === 0) return;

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

    const escapeCell = (val: unknown) => {
      const s = String(val ?? "");
      return `"${s.replace(/"/g, '""')}"`;
    };

    const csv = [
      headers.map(escapeCell).join(","),
      ...rows.map((r) =>
        [
          formatTicketId(r.complaintID),
          r.studentName,
          r.studentNim,
          r.complaintTitle,
          r.complaintCategory,
          r.complaintLocation,
          r.complaintDescription,
          r.complaintDate,
          r.complaintStatus,
          r.staffName ?? "Unassigned",
        ]
          .map(escapeCell)
          .join(",")
      ),
    ].join("\r\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `campuscare-${tab === "complaints" ? "filtered" : "report"}-${
      new Date().toISOString().split("T")[0]
    }.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (!isReady) {
    return (
      <div style={{ padding: "60px", textAlign: "center" }}>
        Loading CampusCare Admin Portal...
      </div>
    );
  }

  const meta = PAGE_META[tab];

  return (
    <div className={`admin-app ${collapsed ? "collapsed" : ""}`}>
      {/* SIDEBAR */}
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
            onClick={() => setTab("dashboard")}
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
            onClick={() => setTab("complaints")}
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
            onClick={() => setTab("staff")}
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
            className={`admin-nav-btn ${tab === "reports" ? "active" : ""}`}
            onClick={() => setTab("reports")}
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
        </nav>

        <div className="admin-portal-links">
          <div className="admin-nav-label" style={{ paddingLeft: "8px" }}>
            Connected Portals
          </div>
          <Link href="/student" className="admin-portal-link">
            <span>Student Portal</span>
            <span>↗</span>
          </Link>
          <Link href="/staff" className="admin-portal-link">
            <span>Staff Portal</span>
            <span>↗</span>
          </Link>
        </div>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-note">
            <strong>A better campus, together.</strong>
            <p>
              Review student reports, assign staff owners, and sync live with
              Student &amp; Staff portals.
            </p>
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">AU</div>
            <div className="admin-profile-text">
              <strong>Admin User</strong>
              <small>Superadmin</small>
            </div>
            <button
              type="button"
              className="admin-collapse-btn"
              onClick={() => setCollapsed(!collapsed)}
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

      {/* MAIN CONTENT */}
      <div className="admin-main-wrapper">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>Workspace</span> / <b>{meta.title}</b>
          </div>
          <div className="admin-header-tools">
            <button
              type="button"
              className="admin-search-btn"
              onClick={() => setTab("complaints")}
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
              {storageMode === "supabase" ? "Supabase Live" : "Unified Demo Sync"}
            </span>
          </div>
        </header>

        <main className="admin-main">
          {flash && (
            <div className={`alert alert-${flash.type}`}>
              <span>{flash.text}</span>
              <button
                type="button"
                onClick={clearFlash}
                style={{
                  background: "transparent",
                  border: "none",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>
          )}

          <div className="admin-heading">
            <div>
              <span className="admin-eyebrow">{meta.eyebrow}</span>
              <h1>{meta.title}</h1>
              <p className="admin-description">{meta.description}</p>
            </div>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportCSV}
              >
                Export {tab === "complaints" ? "filtered CSV" : "report"}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowNewModal(true)}
              >
                + New complaint
              </button>
            </div>
          </div>

          {/* TAB 1: DASHBOARD */}
          {tab === "dashboard" && (
            <>
              <div className="admin-metrics">
                <button
                  type="button"
                  className="admin-metric"
                  onClick={() => {
                    resetFilters();
                    setTab("complaints");
                  }}
                >
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">Total complaints</span>
                    <span className="admin-metric-icon">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M4 4h16l2 11v5H2v-5L4 4Z" />
                      </svg>
                    </span>
                  </div>
                  <span className="admin-metric-value">{totalCount}</span>
                  <span className="admin-metric-note">
                    All campus submissions
                  </span>
                </button>

                <button
                  type="button"
                  className="admin-metric"
                  onClick={() => {
                    resetFilters();
                    setStatusFilter("Pending");
                    setTab("complaints");
                  }}
                >
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">Pending review</span>
                    <span className="admin-metric-icon amber">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                    </span>
                  </div>
                  <span className="admin-metric-value">{pendingCount}</span>
                  <span className="admin-metric-note">
                    Awaiting verification
                  </span>
                </button>

                <button
                  type="button"
                  className="admin-metric"
                  onClick={() => {
                    resetFilters();
                    setStatusFilter("active");
                    setTab("complaints");
                  }}
                >
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">Active work</span>
                    <span className="admin-metric-icon purple">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M3 12h4l3-8 4 16 3-8h4" />
                      </svg>
                    </span>
                  </div>
                  <span className="admin-metric-value">{activeWorkCount}</span>
                  <span className="admin-metric-note">
                    Verified + in progress
                  </span>
                </button>

                <button
                  type="button"
                  className="admin-metric"
                  onClick={() => {
                    resetFilters();
                    setStatusFilter("Resolved");
                    setTab("complaints");
                  }}
                >
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">Resolved</span>
                    <span className="admin-metric-icon green">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="m8 12 3 3 5-6" />
                      </svg>
                    </span>
                  </div>
                  <span className="admin-metric-value">{resolvedCount}</span>
                  <span className="admin-metric-note">
                    {totalCount
                      ? `${Math.round(
                          (resolvedCount / totalCount) * 100
                        )}% of all complaints`
                      : "No submissions yet"}
                  </span>
                </button>
              </div>

              <div className="admin-two-col">
                <section className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Recent complaints</h2>
                      <p>The latest submissions across campus</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setTab("complaints")}
                    >
                      View all →
                    </button>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Complaint</th>
                          <th>Status</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {allComplaints.slice(0, 5).map((c) => (
                          <tr key={c.complaintID}>
                            <td>
                              <strong style={{ display: "block", color: "#060817" }}>
                                {c.complaintTitle}
                              </strong>
                              <small style={{ color: "#7A8499" }}>
                                {formatTicketId(c.complaintID)} · {c.studentName}
                              </small>
                            </td>
                            <td>
                              <StatusBadge status={c.complaintStatus} />
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ padding: "5px 12px" }}
                                onClick={() => openDetails(c)}
                              >
                                View →
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Needs your attention</h2>
                      <p>Oldest pending submissions first</p>
                    </div>
                    <span className="status-badge badge-pending">
                      {pendingCount} pending
                    </span>
                  </div>
                  <div className="admin-attention-list">
                    {attentionList.length === 0 ? (
                      <p
                        style={{
                          padding: "24px 0",
                          color: "#7A8499",
                          textAlign: "center",
                        }}
                      >
                        All caught up — no complaints awaiting review.
                      </p>
                    ) : (
                      attentionList.map((c) => (
                        <article
                          key={c.complaintID}
                          className="admin-attention-item"
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "12px",
                              color: "#7A8499",
                              marginBottom: "6px",
                            }}
                          >
                            <span>{formatTicketId(c.complaintID)}</span>
                            <span>{formatShortDate(c.complaintDate)}</span>
                          </div>
                          <strong
                            style={{
                              display: "block",
                              color: "#060817",
                              marginBottom: "4px",
                            }}
                          >
                            {c.complaintTitle}
                          </strong>
                          <p
                            style={{
                              fontSize: "13px",
                              color: "#7A8499",
                              marginBottom: "10px",
                            }}
                          >
                            {c.complaintLocation ?? "Location not specified"}
                          </p>
                          <button
                            type="button"
                            onClick={() => openDetails(c)}
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "#16254F",
                              fontWeight: 700,
                              fontSize: "13px",
                              cursor: "pointer",
                            }}
                          >
                            Review &amp; assign →
                          </button>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              </div>

              <section className="admin-panel">
                <div className="admin-panel-head">
                  <div>
                    <h2>Resolution pipeline</h2>
                    <p>Every complaint, from submission to solution</p>
                  </div>
                  <span style={{ fontSize: "13px", color: "#7A8499" }}>
                    {totalCount} total
                  </span>
                </div>
                <div style={{ padding: "26px" }}>
                  <div className="admin-segment-track">
                    {COMPLAINT_STATUSES.map((st) => {
                      const cnt = countStatus(st);
                      const pct = totalCount ? (cnt / totalCount) * 100 : 0;
                      const color =
                        st === "Pending"
                          ? "#f59e0b"
                          : st === "Verified"
                          ? "#3b82f6"
                          : st === "In Progress"
                          ? "#765C9A"
                          : "#10b981";
                      return (
                        <span
                          key={st}
                          style={{ width: `${pct}%`, background: color }}
                        />
                      );
                    })}
                  </div>
                  <div className="admin-legend">
                    {COMPLAINT_STATUSES.map((st) => {
                      const cnt = countStatus(st);
                      const pct = totalCount
                        ? Math.round((cnt / totalCount) * 100)
                        : 0;
                      const color =
                        st === "Pending"
                          ? "#f59e0b"
                          : st === "Verified"
                          ? "#3b82f6"
                          : st === "In Progress"
                          ? "#765C9A"
                          : "#10b981";
                      return (
                        <div key={st}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              fontSize: "12px",
                              color: "#7A8499",
                            }}
                          >
                            <span
                              style={{
                                width: "10px",
                                height: "10px",
                                borderRadius: "50%",
                                background: color,
                              }}
                            />
                            {st}
                          </div>
                          <div
                            style={{
                              fontFamily: "var(--font-serif)",
                              fontSize: "20px",
                              fontWeight: 700,
                              color: "#060817",
                              marginTop: "4px",
                            }}
                          >
                            {cnt}{" "}
                            <small style={{ fontSize: "12px", color: "#7A8499" }}>
                              · {pct}%
                            </small>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </>
          )}

          {/* TAB 2: COMPLAINTS TABLE */}
          {tab === "complaints" && (
            <div className="admin-panel">
              <div
                style={{
                  padding: "18px 24px",
                  display: "flex",
                  gap: "12px",
                  flexWrap: "wrap",
                  borderBottom: "1px solid #E3E8EF",
                  background: "#FAFBFC",
                }}
              >
                <input
                  type="search"
                  className="form-control"
                  style={{ flex: 1, minWidth: "220px" }}
                  placeholder="Search title, #ID, student, location..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPageNumber(1);
                  }}
                />
                <select
                  className="form-select"
                  style={{ width: "auto" }}
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPageNumber(1);
                  }}
                >
                  <option value="all">All statuses</option>
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  <option value="active">Active work</option>
                </select>
                <select
                  className="form-select"
                  style={{ width: "auto" }}
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPageNumber(1);
                  }}
                >
                  <option value="all">All categories</option>
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  className="form-select"
                  style={{ width: "auto" }}
                  value={sortOrder}
                  onChange={(e) =>
                    setSortOrder(
                      e.target.value as "newest" | "oldest" | "title"
                    )
                  }
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="title">Title A–Z</option>
                </select>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={resetFilters}
                >
                  Reset
                </button>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Complaint</th>
                      <th>Category</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th>Assigned Staff</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{ textAlign: "center", padding: "48px 20px" }}
                        >
                          No matching complaints found.
                        </td>
                      </tr>
                    ) : (
                      paginatedRows.map((c) => (
                        <tr key={c.complaintID}>
                          <td style={{ fontFamily: "monospace", color: "#7A8499" }}>
                            {formatTicketId(c.complaintID)}
                          </td>
                          <td>
                            <strong style={{ display: "block", color: "#060817" }}>
                              {c.complaintTitle}
                            </strong>
                            <small style={{ color: "#7A8499" }}>
                              {c.studentName} ·{" "}
                              {c.complaintLocation ?? "Campus Building"}
                            </small>
                          </td>
                          <td>
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 600,
                                background: "#F4F6F9",
                                padding: "4px 10px",
                                borderRadius: "99px",
                                color: "#16254F",
                              }}
                            >
                              {c.complaintCategory}
                            </span>
                          </td>
                          <td style={{ color: "#7A8499" }}>
                            {formatShortDate(c.complaintDate)}
                          </td>
                          <td>
                            <StatusBadge status={c.complaintStatus} />
                          </td>
                          <td
                            style={{
                              color: c.staffName ? "#060817" : "#7A8499",
                              fontWeight: c.staffName ? 600 : 400,
                            }}
                          >
                            {c.staffName ?? "Unassigned"}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: "5px 14px" }}
                              onClick={() => openDetails(c)}
                            >
                              Details →
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  padding: "16px 24px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "13px",
                  color: "#7A8499",
                  borderTop: "1px solid #E3E8EF",
                }}
              >
                <span>
                  Showing {paginatedRows.length} of {filteredComplaints.length}{" "}
                  complaints
                </span>
                <div
                  style={{ display: "flex", gap: "10px", alignItems: "center" }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  >
                    ← Prev
                  </button>
                  <span style={{ fontWeight: 600, color: "#060817" }}>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setPageNumber((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    Next →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STAFF MANAGEMENT */}
          {tab === "staff" && (
            <div className="admin-staff-grid">
              {staffAccounts.map((person) => {
                const activeWorkload = allComplaints.filter(
                  (c) =>
                    c.staffID === person.userID &&
                    c.complaintStatus !== "Resolved"
                ).length;
                const resolvedWorkload = allComplaints.filter(
                  (c) =>
                    c.staffID === person.userID &&
                    c.complaintStatus === "Resolved"
                ).length;
                const initials = person.userName
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <article key={person.userID} className="admin-staff-card">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        marginBottom: "18px",
                        paddingBottom: "18px",
                        borderBottom: "1px solid #E3E8EF",
                      }}
                    >
                      <div className="admin-avatar">{initials}</div>
                      <div>
                        <h2
                          style={{
                            fontFamily: "var(--font-serif)",
                            fontSize: "18px",
                            color: "#060817",
                          }}
                        >
                          {person.userName}
                        </h2>
                        <p style={{ fontSize: "13px", color: "#7A8499" }}>
                          {person.staffTitle ?? "Staff Member"}
                        </p>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "13px",
                        marginBottom: "10px",
                      }}
                    >
                      <span style={{ color: "#7A8499" }}>Department</span>
                      <strong style={{ color: "#060817" }}>
                        {person.department ?? "Operations"}
                      </strong>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "13px",
                        marginBottom: "10px",
                      }}
                    >
                      <span style={{ color: "#7A8499" }}>Active workload</span>
                      <strong style={{ color: "#060817" }}>
                        {activeWorkload} complaints
                      </strong>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "13px",
                        marginBottom: "18px",
                      }}
                    >
                      <span style={{ color: "#7A8499" }}>Resolved</span>
                      <strong style={{ color: "#16a34a" }}>
                        {resolvedWorkload}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ width: "100%" }}
                      onClick={() => {
                        resetFilters();
                        setStaffFilterId(person.userID);
                        setTab("complaints");
                      }}
                    >
                      View assigned complaints →
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          {/* TAB 4: REPORTS */}
          {tab === "reports" && (
            <>
              <div className="admin-metrics">
                <div className="admin-metric">
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">Total complaints</span>
                  </div>
                  <span className="admin-metric-value">{totalCount}</span>
                  <span className="admin-metric-note">
                    All recorded submissions
                  </span>
                </div>
                <div className="admin-metric">
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">Resolution rate</span>
                  </div>
                  <span className="admin-metric-value">
                    {totalCount
                      ? `${Math.round((resolvedCount / totalCount) * 100)}%`
                      : "0%"}
                  </span>
                  <span className="admin-metric-note">
                    {resolvedCount} resolved complaints
                  </span>
                </div>
                <div className="admin-metric">
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">Most reported</span>
                  </div>
                  <span
                    className="admin-metric-value"
                    style={{ fontSize: "22px" }}
                  >
                    {categoryBreakdown[0]?.category ?? "—"}
                  </span>
                  <span className="admin-metric-note">
                    Leading complaint category
                  </span>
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
                    {COMPLAINT_STATUSES.map((st) => {
                      const cnt = countStatus(st);
                      const pct = totalCount
                        ? Math.round((cnt / totalCount) * 100)
                        : 0;
                      const color =
                        st === "Pending"
                          ? "#f59e0b"
                          : st === "Verified"
                          ? "#3b82f6"
                          : st === "In Progress"
                          ? "#765C9A"
                          : "#10b981";
                      return (
                        <div key={st} style={{ marginBottom: "18px" }}>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "13px",
                              marginBottom: "6px",
                            }}
                          >
                            <span style={{ color: "#7A8499" }}>{st}</span>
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
                                background: color,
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
                      <h2>Category breakdown</h2>
                      <p>Where campus support is needed most</p>
                    </div>
                  </div>
                  <div style={{ padding: "24px" }}>
                    {categoryBreakdown.map(({ category, count }) => {
                      const pct = totalCount
                        ? Math.round((count / totalCount) * 100)
                        : 0;
                      return (
                        <div key={category} style={{ marginBottom: "18px" }}>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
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
                  </div>
                </section>
              </div>
            </>
          )}
        </main>
      </div>

      {/* DETAIL / ASSIGN STAFF MODAL */}
      {editingComplaint && (
        <div
          className="admin-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingComplaint(null);
          }}
        >
          <div className="admin-modal">
            <form onSubmit={handleSaveDetails}>
              <div
                style={{
                  padding: "24px 28px",
                  borderBottom: "1px solid #E3E8EF",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <div>
                  <span className="admin-eyebrow">
                    {formatTicketId(editingComplaint.complaintID)} · Complaint
                    details
                  </span>
                  <h2
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "22px",
                      color: "#060817",
                    }}
                  >
                    {editingComplaint.complaintTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingComplaint(null)}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: "6px 12px" }}
                >
                  ✕
                </button>
              </div>

              <div style={{ padding: "24px 28px" }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "16px",
                    marginBottom: "20px",
                    fontSize: "13.5px",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: "11px",
                        textTransform: "uppercase",
                        color: "#7A8499",
                        fontWeight: 700,
                      }}
                    >
                      Student
                    </div>
                    <div>{editingComplaint.studentName}</div>
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: "11px",
                        textTransform: "uppercase",
                        color: "#7A8499",
                        fontWeight: 700,
                      }}
                    >
                      Student ID
                    </div>
                    <div>{editingComplaint.studentNim ?? "-"}</div>
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: "11px",
                        textTransform: "uppercase",
                        color: "#7A8499",
                        fontWeight: 700,
                      }}
                    >
                      Category
                    </div>
                    <div>{editingComplaint.complaintCategory}</div>
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: "11px",
                        textTransform: "uppercase",
                        color: "#7A8499",
                        fontWeight: 700,
                      }}
                    >
                      Submitted
                    </div>
                    <div>{formatShortDate(editingComplaint.complaintDate)}</div>
                  </div>
                </div>

                <div style={{ marginBottom: "18px" }}>
                  <div
                    style={{
                      fontSize: "11px",
                      textTransform: "uppercase",
                      color: "#7A8499",
                      fontWeight: 700,
                      marginBottom: "6px",
                    }}
                  >
                    Location &amp; Description
                  </div>
                  <div
                    style={{
                      background: "#F4F6F9",
                      padding: "14px",
                      borderRadius: "12px",
                      fontSize: "13.5px",
                    }}
                  >
                    <strong style={{ display: "block", marginBottom: "4px" }}>
                      {editingComplaint.complaintLocation ??
                        "Campus Main Building"}
                    </strong>
                    {editingComplaint.complaintDescription}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "16px",
                  }}
                >
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Assigned Staff</label>
                    <select
                      className="form-select"
                      value={editStaffId}
                      onChange={(e) => setEditStaffId(e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {staffAccounts.map((st) => (
                        <option key={st.userID} value={st.userID}>
                          {st.userName} ({st.department ?? "Staff"})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as ComplaintStatus)
                      }
                    >
                      {STATUS_TRANSITIONS[editingComplaint.complaintStatus].map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <p
                  style={{
                    fontSize: "12px",
                    color: "#7A8499",
                    marginTop: "12px",
                  }}
                >
                  Workflow: Pending → Verified → In Progress → Resolved. Assign
                  a staff member before starting or resolving work.
                </p>

                {modalError && (
                  <div
                    className="alert alert-danger"
                    style={{ marginTop: "14px", marginBottom: 0 }}
                  >
                    <span>{modalError}</span>
                  </div>
                )}
              </div>

              <div
                style={{
                  padding: "16px 28px",
                  borderTop: "1px solid #E3E8EF",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  background: "#FAFBFC",
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditingComplaint(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW COMPLAINT MODAL */}
      {showNewModal && (
        <div
          className="admin-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNewModal(false);
          }}
        >
          <div className="admin-modal">
            <form onSubmit={handleCreateAdminComplaint}>
              <div
                style={{
                  padding: "24px 28px",
                  borderBottom: "1px solid #E3E8EF",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <div>
                  <span className="admin-eyebrow">Create a submission</span>
                  <h2
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "22px",
                      color: "#060817",
                    }}
                  >
                    New Complaint
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="btn btn-secondary btn-sm"
                >
                  ✕
                </button>
              </div>

              <div style={{ padding: "24px 28px" }}>
                <div className="form-group">
                  <label className="form-label">Complaint title *</label>
                  <input
                    className="form-control"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Briefly describe the issue"
                  />
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "14px",
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">Student name *</label>
                    <input
                      className="form-control"
                      required
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      placeholder="Alice Smith"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Student ID *</label>
                    <input
                      className="form-control"
                      required
                      value={newStudentNim}
                      onChange={(e) => setNewStudentNim(e.target.value)}
                      placeholder="2201010250"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      className="form-select"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                    >
                      {COMPLAINT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location *</label>
                    <input
                      className="form-control"
                      required
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder="Building and room"
                    />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    required
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="What happened, and what needs attention?"
                  />
                </div>
              </div>

              <div
                style={{
                  padding: "16px 28px",
                  borderTop: "1px solid #E3E8EF",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  background: "#FAFBFC",
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowNewModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Create complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
