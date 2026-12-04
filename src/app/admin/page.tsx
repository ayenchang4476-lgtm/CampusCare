"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  COMPLAINT_STATUS_OPTIONS,
  formatShortDate,
  formatTicketId,
  getStatusLabel,
  StatusBadge,
  useCampusCare,
  type Complaint,
  type ComplaintCategory,
  type ComplaintLocation,
  type ComplaintStatus,
} from "@/store";
import { getPortalPathForRole } from "@/lib/auth/roles";
import {
  ComplaintUpdatesList,
  EvidenceGallery,
} from "@/components/ComplaintDetailsShared";

type AdminPageTab =
  | "dashboard"
  | "complaints"
  | "staff"
  | "catalog"
  | "reports"
  | "profile";

const PAGE_SIZE = 8;

const STATUS_COLORS: Record<ComplaintStatus, string> = {
  pending: "#f59e0b",
  in_progress: "#0284c7",
  resolved: "#10b981",
  rejected: "#dc2626",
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
    description: "Review submissions, assign staff owners, and track progress.",
  },
  staff: {
    eyebrow: "Your campus team",
    title: "Staff Management",
    description: "A balanced workload starts with a clear view of your team.",
  },
  catalog: {
    eyebrow: "Reference catalog",
    title: "Categories & Locations",
    description:
      "Manage active complaint categories and campus locations available to students.",
  },
  reports: {
    eyebrow: "Insights & outcomes",
    title: "Reports",
    description:
      "Understand the volume, progress, and resolution of campus concerns.",
  },
  profile: {
    eyebrow: "Account & directory",
    title: "Admin Profile & Users",
    description: "Update your administrator name, password, and view user profiles.",
  },
};

export default function AdminPortalPage() {
  const router = useRouter();
  const {
    isReady,
    dataLoading,
    storageMode,
    currentUser,
    categories,
    locations,
    allComplaints,
    staffAccounts,
    allProfiles,
    flash,
    clearFlash,
    setFlash,
    logout,
    updateProfile,
    updatePassword,
    adminUpdateComplaint,
    adminDeleteComplaint,
    adminDeleteFeedback,
    adminSaveCategory,
    adminDeleteCategory,
    adminSaveLocation,
    adminDeleteLocation,
  } = useCampusCare();

  const [tab, setTab] = useState<AdminPageTab>("dashboard");
  const [collapsed, setCollapsed] = useState(false);

  // Filters
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [staffFilterId, setStaffFilterId] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "title">(
    "newest"
  );
  const [pageNumber, setPageNumber] = useState(1);

  // Detail/Assign Modal
  const [editingComplaintId, setEditingComplaintId] = useState<number | null>(
    null
  );
  const [editStaffId, setEditStaffId] = useState<string>("");
  const [editStatus, setEditStatus] = useState<ComplaintStatus>("pending");
  const [editNote, setEditNote] = useState("");
  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [lightbox, setLightbox] = useState<string | null>(null);

  // Catalog Forms
  const [editingCategory, setEditingCategory] =
    useState<ComplaintCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catActive, setCatActive] = useState(true);
  const [savingCat, setSavingCat] = useState(false);
  const [catError, setCatError] = useState("");

  const [editingLocation, setEditingLocation] =
    useState<ComplaintLocation | null>(null);
  const [locName, setLocName] = useState("");
  const [locDesc, setLocDesc] = useState("");
  const [locActive, setLocActive] = useState(true);
  const [savingLoc, setSavingLoc] = useState(false);
  const [locError, setLocError] = useState("");

  // Admin Profile
  const [adminName, setAdminName] = useState("");
  const [savingAdminProfile, setSavingAdminProfile] = useState(false);
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (!isReady) return;
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (currentUser.roleName !== "admin") {
      router.replace(getPortalPathForRole(currentUser.roleName));
    }
  }, [isReady, currentUser, router]);

  useEffect(() => {
    if (currentUser) {
      setAdminName(currentUser.userName);
    }
  }, [currentUser]);

  const editingComplaint = useMemo(
    () =>
      editingComplaintId !== null
        ? allComplaints.find((c) => c.complaintID === editingComplaintId) ??
          null
        : null,
    [allComplaints, editingComplaintId]
  );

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
        !e.ctrlKey &&
        !e.metaKey
      ) {
        e.preventDefault();
        setTab("complaints");
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingComplaint]);

  const countStatus = (s: ComplaintStatus) =>
    allComplaints.filter((c) => c.complaintStatus === s).length;

  const totalCount = allComplaints.length;
  const pendingCount = countStatus("pending");
  const inProgressCount = countStatus("in_progress");
  const resolvedCount = countStatus("resolved");
  const rejectedCount = countStatus("rejected");
  const unassignedCount = allComplaints.filter(
    (c) =>
      !c.staffID &&
      c.complaintStatus !== "resolved" &&
      c.complaintStatus !== "rejected"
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
        statusFilter === "all" || c.complaintStatus === statusFilter;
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
      .filter((c) => c.complaintStatus === "pending")
      .sort(
        (a, b) =>
          new Date(a.complaintDate).getTime() -
          new Date(b.complaintDate).getTime()
      )
      .slice(0, 4);
  }, [allComplaints]);

  const categoryBreakdown = useMemo(() => {
    const names = Array.from(
      new Set([
        ...categories.map((c) => c.category_name),
        ...allComplaints.map((c) => c.complaintCategory),
      ])
    );
    return names
      .map((cat) => ({
        category: cat,
        count: allComplaints.filter((c) => c.complaintCategory === cat).length,
      }))
      .sort((a, b) => b.count - a.count);
  }, [categories, allComplaints]);

  const activeStaffFilterName = useMemo(() => {
    if (!staffFilterId) return null;
    return (
      staffAccounts.find((s) => s.id === staffFilterId)?.fullName ??
      "Selected staff"
    );
  }, [staffAccounts, staffFilterId]);

  const mostReported = useMemo(() => {
    if (totalCount === 0 || categoryBreakdown.length === 0) {
      return { label: "—", note: "No complaints reported yet" };
    }
    const topCount = categoryBreakdown[0]?.count ?? 0;
    if (topCount <= 0) {
      return { label: "—", note: "No complaints reported yet" };
    }
    const topCategories = categoryBreakdown.filter((c) => c.count === topCount);
    if (topCategories.length > 1) {
      return {
        label: "Tied",
        note: `${topCategories.map((c) => c.category).join(" & ")} (${topCount} each)`,
      };
    }
    return {
      label: topCategories[0].category,
      note: `Leading complaint category (${topCount})`,
    };
  }, [totalCount, categoryBreakdown]);

  const locationBreakdown = useMemo(() => {
    const names = Array.from(
      new Set(allComplaints.map((c) => c.complaintLocation))
    );
    return names
      .map((loc) => ({
        location: loc,
        count: allComplaints.filter((c) => c.complaintLocation === loc).length,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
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
    setEditingComplaintId(c.complaintID);
    setEditStaffId(c.staffID ?? "");
    setEditStatus(c.complaintStatus);
    setEditNote("");
    setModalError("");
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComplaint || modalSaving) return;

    if (editingComplaint.staffID && !editStaffId) {
      setModalError(
        "An assigned complaint cannot be unassigned here. Select a staff member."
      );
      return;
    }

    setModalSaving(true);
    setModalError("");
    const res = await adminUpdateComplaint({
      complaintID: editingComplaint.complaintID,
      complaintStatus: editStatus,
      staffID: editStaffId,
      progressNote: editNote,
    });
    setModalSaving(false);

    if (!res.ok) {
      setModalError(res.error ?? "Unable to update complaint.");
      return;
    }

    setEditingComplaintId(null);
  };

  const handleDeleteComplaint = async () => {
    if (!editingComplaint || modalSaving) return;
    if (
      !window.confirm(
        `Delete complaint ${formatTicketId(editingComplaint.complaintID)} permanently?`
      )
    ) {
      return;
    }
    setModalSaving(true);
    const res = await adminDeleteComplaint(editingComplaint.complaintID);
    setModalSaving(false);
    if (!res.ok) {
      setModalError(res.error ?? "Unable to delete complaint.");
      return;
    }
    setEditingComplaintId(null);
  };

  const handleDeleteFeedback = async (feedbackId: number) => {
    if (modalSaving) return;
    if (!window.confirm("Delete this student feedback?")) return;
    setModalSaving(true);
    const res = await adminDeleteFeedback(feedbackId);
    setModalSaving(false);
    if (!res.ok) {
      setModalError(res.error ?? "Unable to delete feedback.");
    }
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
      const raw = String(val ?? "");
      const safe = /^[=+\-@\t\r\n]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const csv = [
      headers.map(escapeCell).join(","),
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

  if (!isReady || !currentUser || currentUser.roleName !== "admin") {
    return (
      <div className="loading-screen">
        Loading CampusCare Admin Portal...
      </div>
    );
  }

  const adminInitials =
    currentUser.userName
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AD";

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
            className={`admin-nav-btn ${tab === "catalog" ? "active" : ""}`}
            onClick={() => setTab("catalog")}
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

          <button
            type="button"
            className={`admin-nav-btn ${tab === "profile" ? "active" : ""}`}
            onClick={() => setTab("profile")}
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
              {dataLoading
                ? "Syncing..."
                : storageMode === "supabase"
                ? "Supabase Live"
                : "Supabase Offline"}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                await logout();
                router.replace("/login");
                router.refresh();
              }}
            >
              Logout
            </button>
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
                disabled={allComplaints.length === 0}
              >
                Export {tab === "complaints" ? "filtered CSV" : "report"}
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
                    setStatusFilter("pending");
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
                    Awaiting review &amp; assignment
                  </span>
                </button>

                <button
                  type="button"
                  className="admin-metric"
                  onClick={() => {
                    resetFilters();
                    setStatusFilter("in_progress");
                    setTab("complaints");
                  }}
                >
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">In progress</span>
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
                  <span className="admin-metric-value">{inProgressCount}</span>
                  <span className="admin-metric-note">
                    Active staff resolution
                  </span>
                </button>

                <button
                  type="button"
                  className="admin-metric"
                  onClick={() => {
                    resetFilters();
                    setStatusFilter("resolved");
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
                        {allComplaints.length === 0 ? (
                          <tr>
                            <td
                              colSpan={3}
                              style={{
                                textAlign: "center",
                                padding: "32px 16px",
                                color: "#7A8499",
                              }}
                            >
                              {dataLoading
                                ? "Loading complaints..."
                                : "No complaints submitted yet."}
                            </td>
                          </tr>
                        ) : (
                          allComplaints.slice(0, 5).map((c) => (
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
                          ))
                        )}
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
                            {c.complaintLocation}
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
                    {COMPLAINT_STATUS_OPTIONS.map((st) => {
                      const cnt = countStatus(st);
                      const pct = totalCount ? (cnt / totalCount) * 100 : 0;
                      return (
                        <span
                          key={st}
                          style={{
                            width: `${pct}%`,
                            background: STATUS_COLORS[st],
                          }}
                        />
                      );
                    })}
                  </div>
                  <div className="admin-legend">
                    {COMPLAINT_STATUS_OPTIONS.map((st) => {
                      const cnt = countStatus(st);
                      const pct = totalCount
                        ? Math.round((cnt / totalCount) * 100)
                        : 0;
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
                                background: STATUS_COLORS[st],
                              }}
                            />
                            {getStatusLabel(st)}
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
                  ref={searchInputRef}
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
                  {COMPLAINT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {getStatusLabel(s)}
                    </option>
                  ))}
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
                  {categoryBreakdown.map(({ category }) => (
                    <option key={category} value={category}>
                      {category}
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

              {staffFilterId && (
                <div
                  style={{
                    padding: "10px 24px",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    borderBottom: "1px solid #E3E8EF",
                    background: "#F4F6F9",
                    fontSize: "13px",
                    color: "#16254F",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "4px 12px",
                      borderRadius: "99px",
                      background: "#FFFFFF",
                      border: "1px solid #CBD5E1",
                      fontWeight: 600,
                    }}
                  >
                    Filtered by staff: {activeStaffFilterName}
                    <button
                      type="button"
                      aria-label="Clear staff filter"
                      onClick={() => {
                        setStaffFilterId(null);
                        setPageNumber(1);
                      }}
                      style={{
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        color: "#475569",
                        fontWeight: 700,
                        padding: "0 2px",
                        lineHeight: 1,
                      }}
                    >
                      ×
                    </button>
                  </span>
                </div>
              )}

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
                          {dataLoading
                            ? "Loading complaints..."
                            : "No matching complaints found."}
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
                              {c.studentName} · {c.complaintLocation}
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
                    Previous
                  </button>
                  <span>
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
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STAFF MANAGEMENT */}
          {tab === "staff" && (
            <div className="admin-staff-grid">
              {staffAccounts.length === 0 ? (
                <div className="admin-panel" style={{ padding: "36px", textAlign: "center" }}>
                  No Staff profiles found in Supabase.
                </div>
              ) : (
                staffAccounts.map((person) => {
                  const activeWorkload = allComplaints.filter(
                    (c) =>
                      c.staffID === person.id &&
                      c.complaintStatus !== "resolved" &&
                      c.complaintStatus !== "rejected"
                  ).length;
                  const resolvedWorkload = allComplaints.filter(
                    (c) =>
                      c.staffID === person.id &&
                      c.complaintStatus === "resolved"
                  ).length;
                  const initials = person.fullName
                    .split(" ")
                    .filter(Boolean)
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <article key={person.id} className="admin-staff-card">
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
                        <div className="admin-avatar">{initials || "ST"}</div>
                        <div>
                          <h2
                            style={{
                              fontFamily: "var(--font-serif)",
                              fontSize: "18px",
                              color: "#060817",
                            }}
                          >
                            {person.fullName}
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
                          setStaffFilterId(person.id);
                          setTab("complaints");
                        }}
                      >
                        View assigned complaints →
                      </button>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 4: CATEGORIES & LOCATIONS */}
          {tab === "catalog" && (
            <div className="admin-two-col equal">
              {/* Categories Panel */}
              <section className="admin-panel">
                <div className="admin-panel-head">
                  <div>
                    <h2>Complaint Categories ({categories.length})</h2>
                    <p>Active and inactive categories</p>
                  </div>
                </div>
                <div style={{ padding: "20px 24px", borderBottom: "1px solid #E3E8EF" }}>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (savingCat) return;
                      setSavingCat(true);
                      setCatError("");
                      const res = await adminSaveCategory({
                        categoryId: editingCategory?.category_id,
                        categoryName: catName,
                        description: catDesc,
                        isActive: catActive,
                      });
                      setSavingCat(false);
                      if (!res.ok) {
                        setCatError(res.error ?? "Unable to save category.");
                        return;
                      }
                      setEditingCategory(null);
                      setCatName("");
                      setCatDesc("");
                      setCatActive(true);
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">
                        {editingCategory
                          ? `Edit Category #${editingCategory.category_id}`
                          : "New Category Name"}
                      </label>
                      <input
                        className="form-control"
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        placeholder="e.g. Facilities"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description (Optional)</label>
                      <input
                        className="form-control"
                        value={catDesc}
                        onChange={(e) => setCatDesc(e.target.value)}
                        placeholder="Short category description"
                      />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "13px",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={catActive}
                          onChange={(e) => setCatActive(e.target.checked)}
                        />
                        Active
                      </label>
                      <div style={{ display: "flex", gap: "8px" }}>
                        {editingCategory && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setEditingCategory(null);
                              setCatName("");
                              setCatDesc("");
                              setCatActive(true);
                              setCatError("");
                            }}
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={savingCat}
                          className="btn btn-primary btn-sm"
                        >
                          {savingCat
                            ? "Saving..."
                            : editingCategory
                            ? "Update Category"
                            : "Add Category"}
                        </button>
                      </div>
                    </div>
                    {catError && (
                      <div className="alert alert-danger" style={{ marginTop: "12px", marginBottom: 0 }}>
                        <span>{catError}</span>
                      </div>
                    )}
                  </form>
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((cat) => (
                        <tr key={cat.category_id}>
                          <td>
                            <strong style={{ display: "block", color: "#060817" }}>
                              {cat.category_name}
                            </strong>
                            {cat.description && (
                              <small style={{ color: "#7A8499" }}>
                                {cat.description}
                              </small>
                            )}
                          </td>
                          <td>
                            <span
                              className={`status-badge ${
                                cat.is_active ? "badge-resolved" : "badge-rejected"
                              }`}
                            >
                              <span className="status-dot" />
                              {cat.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ marginRight: "6px", padding: "4px 10px" }}
                              onClick={() => {
                                setEditingCategory(cat);
                                setCatName(cat.category_name);
                                setCatDesc(cat.description ?? "");
                                setCatActive(cat.is_active);
                                setCatError("");
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              style={{ padding: "4px 10px" }}
                              onClick={async () => {
                                if (
                                  !window.confirm(
                                    `Delete category "${cat.category_name}"?`
                                  )
                                )
                                  return;
                                const res = await adminDeleteCategory(
                                  cat.category_id
                                );
                                if (!res.ok) {
                                  setCatError(
                                    res.error ?? "Unable to delete category."
                                  );
                                }
                              }}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Locations Panel */}
              <section className="admin-panel">
                <div className="admin-panel-head">
                  <div>
                    <h2>Campus Locations ({locations.length})</h2>
                    <p>Active and inactive locations</p>
                  </div>
                </div>
                <div style={{ padding: "20px 24px", borderBottom: "1px solid #E3E8EF" }}>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (savingLoc) return;
                      setSavingLoc(true);
                      setLocError("");
                      const res = await adminSaveLocation({
                        locationId: editingLocation?.location_id,
                        locationName: locName,
                        locationDescription: locDesc,
                        isActive: locActive,
                      });
                      setSavingLoc(false);
                      if (!res.ok) {
                        setLocError(res.error ?? "Unable to save location.");
                        return;
                      }
                      setEditingLocation(null);
                      setLocName("");
                      setLocDesc("");
                      setLocActive(true);
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">
                        {editingLocation
                          ? `Edit Location #${editingLocation.location_id}`
                          : "New Location Name"}
                      </label>
                      <input
                        className="form-control"
                        value={locName}
                        onChange={(e) => setLocName(e.target.value)}
                        placeholder="e.g. Science Building - Room 302"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description (Optional)</label>
                      <input
                        className="form-control"
                        value={locDesc}
                        onChange={(e) => setLocDesc(e.target.value)}
                        placeholder="Building / floor notes"
                      />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "13px",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={locActive}
                          onChange={(e) => setLocActive(e.target.checked)}
                        />
                        Active
                      </label>
                      <div style={{ display: "flex", gap: "8px" }}>
                        {editingLocation && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setEditingLocation(null);
                              setLocName("");
                              setLocDesc("");
                              setLocActive(true);
                              setLocError("");
                            }}
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={savingLoc}
                          className="btn btn-primary btn-sm"
                        >
                          {savingLoc
                            ? "Saving..."
                            : editingLocation
                            ? "Update Location"
                            : "Add Location"}
                        </button>
                      </div>
                    </div>
                    {locError && (
                      <div className="alert alert-danger" style={{ marginTop: "12px", marginBottom: 0 }}>
                        <span>{locError}</span>
                      </div>
                    )}
                  </form>
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {locations.map((loc) => (
                        <tr key={loc.location_id}>
                          <td>
                            <strong style={{ display: "block", color: "#060817" }}>
                              {loc.location_name}
                            </strong>
                            {loc.location_description && (
                              <small style={{ color: "#7A8499" }}>
                                {loc.location_description}
                              </small>
                            )}
                          </td>
                          <td>
                            <span
                              className={`status-badge ${
                                loc.is_active ? "badge-resolved" : "badge-rejected"
                              }`}
                            >
                              <span className="status-dot" />
                              {loc.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ marginRight: "6px", padding: "4px 10px" }}
                              onClick={() => {
                                setEditingLocation(loc);
                                setLocName(loc.location_name);
                                setLocDesc(loc.location_description ?? "");
                                setLocActive(loc.is_active);
                                setLocError("");
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              style={{ padding: "4px 10px" }}
                              onClick={async () => {
                                if (
                                  !window.confirm(
                                    `Delete location "${loc.location_name}"?`
                                  )
                                )
                                  return;
                                const res = await adminDeleteLocation(
                                  loc.location_id
                                );
                                if (!res.ok) {
                                  setLocError(
                                    res.error ?? "Unable to delete location."
                                  );
                                }
                              }}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: REPORTS */}
          {tab === "reports" && (
            <>
              <div className="admin-metrics">
                <div className="admin-metric">
                  <div className="admin-metric-top">
                    <span className="admin-metric-label">Total complaints</span>
                  </div>
                  <span className="admin-metric-value">{totalCount}</span>
                  <span className="admin-metric-note">
                    {rejectedCount} rejected · {pendingCount} pending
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
                    {mostReported.label}
                  </span>
                  <span className="admin-metric-note">
                    {mostReported.note}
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
                    {COMPLAINT_STATUS_OPTIONS.map((st) => {
                      const cnt = countStatus(st);
                      const pct = totalCount
                        ? Math.round((cnt / totalCount) * 100)
                        : 0;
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
                            <span style={{ color: "#7A8499" }}>
                              {getStatusLabel(st)}
                            </span>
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
                                background: STATUS_COLORS[st],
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
                      <h2>Category &amp; Location summary</h2>
                      <p>Where campus support is needed most</p>
                    </div>
                  </div>
                  <div style={{ padding: "24px" }}>
                    {categoryBreakdown.map(({ category, count }) => {
                      const pct = totalCount
                        ? Math.round((count / totalCount) * 100)
                        : 0;
                      return (
                        <div key={category} style={{ marginBottom: "16px" }}>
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

                    {locationBreakdown.length > 0 && (
                      <div
                        style={{
                          marginTop: "22px",
                          paddingTop: "16px",
                          borderTop: "1px solid #E3E8EF",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "12px",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            color: "#7A8499",
                            marginBottom: "10px",
                          }}
                        >
                          Top Locations
                        </div>
                        {locationBreakdown.map(({ location, count }) => (
                          <div
                            key={location}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "13px",
                              marginBottom: "6px",
                            }}
                          >
                            <span style={{ color: "#060817" }}>{location}</span>
                            <strong>{count}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* TAB 6: ADMIN PROFILE & USERS */}
          {tab === "profile" && (
            <div className="admin-two-col equal">
              <section className="admin-panel" style={{ padding: "24px" }}>
                <h2
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: "20px",
                    marginBottom: "16px",
                  }}
                >
                  Administrator Profile
                </h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (savingAdminProfile) return;
                    setSavingAdminProfile(true);
                    await updateProfile({ userName: adminName });
                    setSavingAdminProfile(false);
                  }}
                  style={{ marginBottom: "28px" }}
                >
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      className="form-control"
                      value={currentUser.userEmail}
                      disabled
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      className="form-control"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingAdminProfile}
                    className="btn btn-primary btn-sm"
                  >
                    {savingAdminProfile ? "Saving..." : "Update Admin Name"}
                  </button>
                </form>

                <h3
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: "18px",
                    marginBottom: "14px",
                  }}
                >
                  Change Password
                </h3>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (savingPass) return;
                    if (newPass.length < 6 || newPass !== confirmPass) {
                      setFlash({
                        type: "danger",
                        text: "Minimum 6 characters and passwords must match.",
                      });
                      return;
                    }
                    setSavingPass(true);
                    const ok = await updatePassword(newPass);
                    setSavingPass(false);
                    if (ok) {
                      setNewPass("");
                      setConfirmPass("");
                    }
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input
                      type="password"
                      className="form-control"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm Password</label>
                    <input
                      type="password"
                      className="form-control"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingPass}
                    className="btn btn-secondary btn-sm"
                  >
                    {savingPass ? "Updating..." : "Update Password"}
                  </button>
                </form>
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head">
                  <div>
                    <h2>Registered Profiles ({allProfiles.length})</h2>
                    <p>Profiles visible to Admin under RLS</p>
                  </div>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Details</th>
                        <th>Role ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allProfiles.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <strong style={{ color: "#060817" }}>
                              {p.full_name || "Unnamed User"}
                            </strong>
                          </td>
                          <td style={{ fontSize: "12.5px", color: "#7A8499" }}>
                            {p.student_nim
                              ? `NIM: ${p.student_nim}`
                              : p.department || p.faculty || "—"}
                          </td>
                          <td>{p.role_id}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* DETAIL / ASSIGN STAFF MODAL */}
      {editingComplaint && (
        <div
          className="admin-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingComplaintId(null);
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
                  onClick={() => setEditingComplaintId(null)}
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
                      Student ID (NIM)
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
                      {editingComplaint.complaintLocation}
                    </strong>
                    {editingComplaint.complaintDescription}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "16px",
                    marginBottom: "16px",
                  }}
                >
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Assigned Staff (via RPC)</label>
                    <select
                      className="form-select"
                      value={editStaffId}
                      onChange={(e) => setEditStaffId(e.target.value)}
                    >
                      <option value="">
                        {editingComplaint.staffID
                          ? "Select Staff"
                          : "Unassigned"}
                      </option>
                      {staffAccounts.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.fullName} ({st.department ?? "Staff"})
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
                      {COMPLAINT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {getStatusLabel(st)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Admin Note (Optional)</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    placeholder="Add an internal/status note..."
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                  />
                </div>

                {/* Evidence */}
                <div style={{ marginBottom: "18px" }}>
                  <div
                    style={{
                      fontSize: "11px",
                      textTransform: "uppercase",
                      color: "#7A8499",
                      fontWeight: 700,
                      marginBottom: "8px",
                    }}
                  >
                    Evidence Attachments
                  </div>
                  <EvidenceGallery
                    evidences={editingComplaint.evidences}
                    onPreviewImage={(url) => setLightbox(url)}
                  />
                </div>

                {/* Updates */}
                <div style={{ marginBottom: "18px" }}>
                  <div
                    style={{
                      fontSize: "11px",
                      textTransform: "uppercase",
                      color: "#7A8499",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  >
                    Status &amp; Progress History
                  </div>
                  <ComplaintUpdatesList updates={editingComplaint.updates} />
                </div>

                {/* Feedback */}
                {editingComplaint.feedback && (
                  <div
                    style={{
                      background: "#F4F6F9",
                      padding: "14px",
                      borderRadius: "12px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <div style={{ color: "#d97706", fontWeight: 700 }}>
                        {"★".repeat(editingComplaint.feedback.feedbackRating)} (
                        {editingComplaint.feedback.feedbackRating}/5)
                      </div>
                      {editingComplaint.feedback.feedbackComment && (
                        <div style={{ fontSize: "13px", marginTop: "4px" }}>
                          &ldquo;{editingComplaint.feedback.feedbackComment}
                          &rdquo;
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={modalSaving}
                      onClick={() =>
                        handleDeleteFeedback(
                          editingComplaint.feedback!.feedbackID
                        )
                      }
                    >
                      Delete Feedback
                    </button>
                  </div>
                )}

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
                  justifyContent: "space-between",
                  gap: "12px",
                  background: "#FAFBFC",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={modalSaving}
                  onClick={handleDeleteComplaint}
                >
                  Delete Complaint
                </button>
                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingComplaintId(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalSaving}
                    className="btn btn-primary btn-sm"
                  >
                    {modalSaving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {lightbox && (
        <div className="lightbox-backdrop" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="Evidence preview" />
        </div>
      )}
    </div>
  );
}
