"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCampusCare } from "@/store";
import { getPortalPathForRole } from "@/lib/auth/roles";
import {
  buildComplaintsCsv,
  downloadCsv,
  formatTicketId,
} from "@/lib/formatters";
import {
  getComplaintUrgency,
  type ComplaintUrgencyLevel,
} from "@/lib/complaints/urgency";
import type { ManagedStaffRecord } from "@/components/AdminStaffManager";
import { EvidenceLightbox } from "@/components/ui/EvidenceLightbox";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { AdminDashboardTab } from "@/components/admin/AdminDashboardTab";
import { AdminComplaintsTab } from "@/components/admin/AdminComplaintsTab";
import { AdminStaffTab } from "@/components/admin/AdminStaffTab";
import { AdminCatalogTab } from "@/components/admin/AdminCatalogTab";
import { AdminReportsTab } from "@/components/admin/AdminReportsTab";
import { AdminProfileTab } from "@/components/admin/AdminProfileTab";
import { AdminComplaintModal } from "@/components/admin/AdminComplaintModal";
import {
  ADMIN_PAGE_META,
  type AdminPageTab,
} from "@/components/admin/types";
import type { Complaint, ComplaintStatus } from "@/types/campuscare";

const PAGE_SIZE = 8;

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
    refreshData,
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

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [urgencyFilter, setUrgencyFilter] = useState<
    "all" | ComplaintUrgencyLevel
  >("all");
  const [staffFilterId, setStaffFilterId] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<
    "newest" | "oldest" | "title" | "urgency"
  >("newest");
  const [pageNumber, setPageNumber] = useState(1);
  const [deactivatedStaffIds, setDeactivatedStaffIds] = useState<Set<string>>(
    () => new Set()
  );

  const [editingComplaintId, setEditingComplaintId] = useState<number | null>(
    null
  );
  const [lightbox, setLightbox] = useState<string | null>(null);

  const syncDeactivatedStaffIds = useCallback((staffList: ManagedStaffRecord[]) => {
    setDeactivatedStaffIds(
      new Set(staffList.filter((s) => !s.isActive).map((s) => s.id))
    );
  }, []);

  useEffect(() => {
    if (!isReady || !currentUser || currentUser.roleName !== "admin") return;
    let active = true;
    void fetch("/api/admin/staff")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; staff?: ManagedStaffRecord[] } | null) => {
        if (!active || !json?.ok || !Array.isArray(json.staff)) return;
        syncDeactivatedStaffIds(json.staff);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isReady, currentUser, syncDeactivatedStaffIds]);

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

  const editingComplaint = useMemo(
    () =>
      editingComplaintId !== null
        ? allComplaints.find((c) => c.complaintID === editingComplaintId) ??
          null
        : null,
    [allComplaints, editingComplaintId]
  );

  const focusComplaintsSearch = useCallback(() => {
    setTab("complaints");
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }, []);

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
        focusComplaintsSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingComplaint, focusComplaintsSearch]);

  const countStatus = useCallback(
    (s: ComplaintStatus) =>
      allComplaints.filter((c) => c.complaintStatus === s).length,
    [allComplaints]
  );

  const totalCount = allComplaints.length;
  const pendingCount = countStatus("pending");
  const inProgressCount = countStatus("in_progress");
  const resolvedCount = countStatus("resolved");
  const rejectedCount = countStatus("rejected");
  const unassignedCount = useMemo(
    () =>
      allComplaints.filter(
        (c) =>
          !c.staffID &&
          c.complaintStatus !== "resolved" &&
          c.complaintStatus !== "rejected"
      ).length,
    [allComplaints]
  );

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
      const urgencyMatch =
        urgencyFilter === "all" ||
        getComplaintUrgency(c).level === urgencyFilter;
      const staffMatch = !staffFilterId || c.staffID === staffFilterId;

      return (
        text.includes(q) &&
        statusMatch &&
        categoryMatch &&
        urgencyMatch &&
        staffMatch
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === "title") {
        return a.complaintTitle.localeCompare(b.complaintTitle);
      }
      if (sortOrder === "urgency") {
        return (
          getComplaintUrgency(b).weight - getComplaintUrgency(a).weight ||
          new Date(a.complaintDate).getTime() -
            new Date(b.complaintDate).getTime()
        );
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
    urgencyFilter,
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

  const attentionList = useMemo(
    () =>
      allComplaints
        .filter((c) => c.complaintStatus === "pending")
        .sort(
          (a, b) =>
            getComplaintUrgency(b).weight - getComplaintUrgency(a).weight ||
            new Date(a.complaintDate).getTime() -
              new Date(b.complaintDate).getTime()
        )
        .slice(0, 4),
    [allComplaints]
  );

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
    setUrgencyFilter("all");
    setStaffFilterId(null);
    setSortOrder("newest");
    setPageNumber(1);
  };

  const openDetails = (c: Complaint) => {
    setEditingComplaintId(c.complaintID);
  };

  const handleExportCSV = () => {
    const rows = tab === "complaints" ? filteredComplaints : allComplaints;
    if (rows.length === 0) return;
    const csv = buildComplaintsCsv(rows);
    downloadCsv(
      csv,
      `campuscare-${tab === "complaints" ? "filtered" : "report"}-${
        new Date().toISOString().split("T")[0]
      }.csv`
    );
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

  const meta = ADMIN_PAGE_META[tab];

  return (
    <div className={`admin-app ${collapsed ? "collapsed" : ""}`}>
      <AdminSidebar
        tab={tab}
        collapsed={collapsed}
        pendingCount={pendingCount}
        currentUser={currentUser}
        adminInitials={adminInitials}
        onSelectTab={setTab}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
      />

      <div className="admin-main-wrapper">
        <AdminTopbar
          title={meta.title}
          dataLoading={dataLoading}
          storageMode={storageMode}
          onSearchClick={focusComplaintsSearch}
          onLogout={async () => {
            await logout();
            router.replace("/login");
            router.refresh();
          }}
        />

        <main className="admin-main">
          {flash && (
            <div className={`alert alert-${flash.type}`}>
              <span>{flash.text}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={clearFlash}
                className="close-btn"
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

          {tab === "dashboard" && (
            <AdminDashboardTab
              allComplaints={allComplaints}
              attentionList={attentionList}
              dataLoading={dataLoading}
              totalCount={totalCount}
              pendingCount={pendingCount}
              inProgressCount={inProgressCount}
              resolvedCount={resolvedCount}
              countStatus={countStatus}
              onFilterByStatus={(status) => {
                resetFilters();
                setStatusFilter(status);
                setTab("complaints");
              }}
              onViewAllComplaints={() => setTab("complaints")}
              onOpenDetails={openDetails}
            />
          )}

          {tab === "complaints" && (
            <AdminComplaintsTab
              searchInputRef={searchInputRef}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              categoryFilter={categoryFilter}
              urgencyFilter={urgencyFilter}
              sortOrder={sortOrder}
              staffFilterId={staffFilterId}
              activeStaffFilterName={activeStaffFilterName}
              categoryBreakdown={categoryBreakdown}
              paginatedRows={paginatedRows}
              filteredTotal={filteredComplaints.length}
              currentPage={currentPage}
              totalPages={totalPages}
              dataLoading={dataLoading}
              onSearchChange={(val) => {
                setSearchQuery(val);
                setPageNumber(1);
              }}
              onStatusChange={(val) => {
                setStatusFilter(val);
                setPageNumber(1);
              }}
              onCategoryChange={(val) => {
                setCategoryFilter(val);
                setPageNumber(1);
              }}
              onUrgencyChange={(val) => {
                setUrgencyFilter(val);
                setPageNumber(1);
              }}
              onSortChange={setSortOrder}
              onResetFilters={resetFilters}
              onClearStaffFilter={() => {
                setStaffFilterId(null);
                setPageNumber(1);
              }}
              onPageChange={setPageNumber}
              onOpenDetails={openDetails}
            />
          )}

          {tab === "staff" && (
            <AdminStaffTab
              staffAccounts={staffAccounts}
              allComplaints={allComplaints}
              onViewStaffComplaints={(staffId) => {
                resetFilters();
                setStaffFilterId(staffId);
                setTab("complaints");
              }}
              onRefreshStore={refreshData}
              onStaffStatusChange={syncDeactivatedStaffIds}
              onFlash={setFlash}
            />
          )}

          {tab === "catalog" && (
            <AdminCatalogTab
              categories={categories}
              locations={locations}
              onSaveCategory={adminSaveCategory}
              onDeleteCategory={adminDeleteCategory}
              onSaveLocation={adminSaveLocation}
              onDeleteLocation={adminDeleteLocation}
            />
          )}

          {tab === "reports" && (
            <AdminReportsTab
              totalCount={totalCount}
              pendingCount={pendingCount}
              resolvedCount={resolvedCount}
              rejectedCount={rejectedCount}
              unassignedCount={unassignedCount}
              mostReported={mostReported}
              categoryBreakdown={categoryBreakdown}
              locationBreakdown={locationBreakdown}
              countStatus={countStatus}
            />
          )}

          {tab === "profile" && (
            <AdminProfileTab
              currentUser={currentUser}
              allProfiles={allProfiles}
              onUpdateProfile={updateProfile}
              onUpdatePassword={updatePassword}
              onFlash={setFlash}
            />
          )}
        </main>
      </div>

      <AdminComplaintModal
        complaint={editingComplaint}
        staffAccounts={staffAccounts}
        deactivatedStaffIds={deactivatedStaffIds}
        onClose={() => setEditingComplaintId(null)}
        onSave={adminUpdateComplaint}
        onDeleteComplaint={adminDeleteComplaint}
        onDeleteFeedback={adminDeleteFeedback}
        onPreviewImage={setLightbox}
      />

      <EvidenceLightbox imageUrl={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}
