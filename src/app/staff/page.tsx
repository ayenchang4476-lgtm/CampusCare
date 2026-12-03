"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ComplaintStatus,
  FlashBanner,
  Footer,
  formatLongDate,
  formatShortDate,
  formatTicketId,
  StatusBadge,
  useCampusCare,
} from "@/store";

type StaffView = "overview" | "assigned" | "detail" | "feedback" | "profile";
type FilterOpt = "all" | ComplaintStatus;

export default function StaffPortalPage() {
  const router = useRouter();
  const {
    isReady,
    currentUser,
    staffAccounts,
    allComplaints,
    switchAccount,
    updateProfile,
    updatePassword,
    staffUpdateComplaint,
    getAnyComplaintById,
    logout,
    setFlash,
  } = useCampusCare();

  const [view, setView] = useState<StaffView>("overview");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterOpt>("all");
  const [query, setQuery] = useState("");

  const [resStatus, setResStatus] = useState<ComplaintStatus>("In Progress");
  const [note, setNote] = useState("");
  const [resFile, setResFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const [sName, setSName] = useState("");
  const [sTitle, setSTitle] = useState("");
  const [sDept, setSDept] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  const activeStaff =
    currentUser?.roleID === 2 ? currentUser : staffAccounts[0] ?? currentUser;

  useEffect(() => {
    if (isReady && !currentUser) router.replace("/login");
  }, [isReady, currentUser, router]);

  useEffect(() => {
    if (!activeStaff) return;
    setSName(activeStaff.userName);
    setSTitle(activeStaff.staffTitle ?? "Staff Member");
    setSDept(activeStaff.department ?? "Facilities");
  }, [activeStaff]);

  const staffComplaints = useMemo(
    () => allComplaints.filter((c) => c.staffID === activeStaff?.userID),
    [allComplaints, activeStaff]
  );

  const selected = selectedId ? getAnyComplaintById(selectedId) : null;

  useEffect(() => {
    if (!selected) return;
    setResStatus(
      ["Pending", "Verified"].includes(selected.complaintStatus)
        ? "In Progress"
        : selected.complaintStatus
    );
    setNote(selected.staffProgressNote ?? "");
  }, [selected]);

  const readyC = staffComplaints.filter((c) =>
    ["Pending", "Verified"].includes(c.complaintStatus)
  ).length;
  const progressC = staffComplaints.filter(
    (c) => c.complaintStatus === "In Progress"
  ).length;
  const resolvedC = staffComplaints.filter(
    (c) => c.complaintStatus === "Resolved"
  ).length;

  const feedbackList = staffComplaints.filter(
    (c) => c.complaintStatus === "Resolved" && Boolean(c.feedback)
  );
  const avgRating = feedbackList.length
    ? (
        feedbackList.reduce(
          (sum, c) => sum + (c.feedback?.feedbackRating ?? 0),
          0
        ) / feedbackList.length
      ).toFixed(1)
    : "—";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staffComplaints.filter((c) => {
      if (statusFilter !== "all" && c.complaintStatus !== statusFilter)
        return false;
      if (!q) return true;
      return [
        formatTicketId(c.complaintID),
        c.complaintTitle,
        c.complaintDescription,
        c.complaintLocation,
        c.studentName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [staffComplaints, statusFilter, query]);

  const goTo = (next: StaffView, id?: number) => {
    if (id !== undefined) {
      setSelectedId(id);
      setResFile(null);
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!isReady || !activeStaff) {
    return (
      <div className="loading-screen">Loading CampusCare Staff Portal...</div>
    );
  }

  const firstName = activeStaff.userName.split(" ")[0];
  const initial = firstName.charAt(0).toUpperCase();

  return (
    <>
      <header className="header-wrapper">
        <div className="floating-navbar container">
          <button
            type="button"
            onClick={() => goTo("overview")}
            className="brand-logo"
            style={{ background: "none", border: "none", cursor: "pointer" }}
          >
            <div className="brand-icon">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            </div>
            <div className="brand-text" style={{ textAlign: "left" }}>
              <span className="brand-title">CampusCare</span>
              <span className="brand-subtitle">Staff Portal</span>
            </div>
          </button>

          <nav>
            <ul className="nav-links">
              {(
                [
                  { id: "overview", label: "Overview" },
                  {
                    id: "assigned",
                    label: `Assigned (${staffComplaints.length})`,
                  },
                  { id: "feedback", label: "Feedback" },
                ] as const
              ).map((nav) => (
                <li key={nav.id}>
                  <button
                    type="button"
                    onClick={() => goTo(nav.id)}
                    className={`nav-link ${
                      view === nav.id ||
                      (nav.id === "assigned" && view === "detail")
                        ? "active"
                        : ""
                    }`}
                    style={{ border: "none", cursor: "pointer" }}
                  >
                    {nav.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="nav-user">
            <button
              type="button"
              onClick={() => goTo("profile")}
              className={`user-badge ${view === "profile" ? "active" : ""}`}
            >
              <div className="user-avatar">{initial}</div>
              <span>{firstName}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/login");
              }}
              className="btn btn-outline btn-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <FlashBanner />

      <main className="main-content">
        {/* OVERVIEW */}
        {view === "overview" && (
          <div className="container">
            <section className="hero-card">
              <div style={{ maxWidth: "660px", position: "relative", zIndex: 2 }}>
                <div className="hero-tag">
                  Staff Operations · {activeStaff.department ?? "General"}
                </div>
                <h1 className="hero-title">Welcome, {activeStaff.userName}</h1>
                <p className="hero-desc">
                  Review complaints assigned by Admin, log on-site repair
                  progress, upload resolution proof, and view student feedback.
                </p>
                <div className="hero-actions">
                  <button
                    type="button"
                    onClick={() => goTo("assigned")}
                    className="btn-pill-arrow btn-light"
                  >
                    <span>View Assigned Queue</span>
                    <span className="arrow-circle">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo("feedback")}
                    className="btn-pill-arrow btn-glass"
                  >
                    <span>Student Feedback</span>
                    <span className="arrow-circle">↗</span>
                  </button>
                </div>
              </div>
              <div className="hero-emblem" aria-hidden="true">
                <svg
                  width="68"
                  height="68"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                </svg>
              </div>
            </section>

            <section className="report-activity-section">
              <div className="report-activity-card">
                <div className="report-activity-header">
                  <span>Assigned Workload Overview</span>
                  <span className="live-pill">
                    <span className="live-pill-dot" />
                    {activeStaff.staffTitle ?? "STAFF"}
                  </span>
                </div>
                <div className="activity-stats-grid">
                  {[
                    {
                      n: staffComplaints.length,
                      label: "Assigned Total",
                      color: "var(--color-midnight)",
                    },
                    { n: readyC, label: "Ready to Start", color: "#3b82f6" },
                    { n: progressC, label: "In Progress", color: "#0284c7" },
                    { n: resolvedC, label: "Resolved", color: "#16a34a" },
                  ].map((s) => (
                    <div key={s.label} className="activity-stat-box">
                      <div>
                        <div className="stat-number" style={{ color: s.color }}>
                          {s.n}
                        </div>
                        <div className="stat-label">{s.label}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <div className="detail-grid" style={{ alignItems: "start" }}>
              <section>
                <div className="section-header">
                  <div>
                    <h2 className="section-title">
                      Recent Assigned Complaints
                    </h2>
                    <p className="section-subtitle">
                      Tickets routed to {activeStaff.userName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goTo("assigned")}
                    className="btn btn-outline btn-sm"
                  >
                    View All ({staffComplaints.length}) →
                  </button>
                </div>

                {staffComplaints.length === 0 ? (
                  <div className="modern-card" style={{ textAlign: "center" }}>
                    No complaints assigned to {activeStaff.userName}.
                  </div>
                ) : (
                  <div className="recent-reports-panel">
                    {staffComplaints.slice(0, 4).map((item) => (
                      <div key={item.complaintID} className="recent-report-row">
                        <div className="recent-report-main">
                          <div className="recent-report-meta-top">
                            <span className="complaint-id">
                              {formatTicketId(item.complaintID)}
                            </span>
                            <span className="recent-report-category">
                              {item.complaintCategory}
                            </span>
                            <span className="recent-report-date">
                              {formatShortDate(item.complaintDate)}
                            </span>
                          </div>
                          <h3 className="recent-report-title">
                            {item.complaintTitle}
                          </h3>
                          <p className="recent-report-desc">
                            {item.complaintLocation} · {item.studentName}
                          </p>
                        </div>
                        <div className="recent-report-actions">
                          <StatusBadge status={item.complaintStatus} />
                          <button
                            type="button"
                            onClick={() => goTo("detail", item.complaintID)}
                            className="btn btn-secondary btn-sm"
                          >
                            Resolve / Update →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <aside className="modern-card">
                <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "14px" }}>
                  Staff Summary
                </h3>
                <div style={{ display: "grid", gap: "10px", fontSize: "13px", marginBottom: "18px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--color-slate)" }}>Department</span>
                    <strong>{activeStaff.department}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--color-slate)" }}>Rating</span>
                    <strong style={{ color: "#d97706" }}>
                      ★ {avgRating} ({feedbackList.length})
                    </strong>
                  </div>
                </div>

                <span className="eyebrow-label">Switch Staff Account</span>
                {staffAccounts.map((st) => {
                  const act = st.userID === activeStaff.userID;
                  return (
                    <div
                      key={st.userID}
                      className={`account-switch-item ${act ? "active" : ""}`}
                      style={{ padding: "10px 12px" }}
                    >
                      <div>
                        <div style={{ fontSize: "13px", fontWeight: 700 }}>
                          {st.userName}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--color-slate)" }}>
                          {st.department}
                        </div>
                      </div>
                      {act ? (
                        <span className="status-badge badge-resolved">
                          Active
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => switchAccount(st.userID)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: "3px 10px", fontSize: "11px" }}
                        >
                          Switch
                        </button>
                      )}
                    </div>
                  );
                })}
              </aside>
            </div>
          </div>
        )}

        {/* ASSIGNED QUEUE */}
        {view === "assigned" && (
          <div className="container">
            <div className="section-header">
              <div>
                <h1 className="section-title">Assigned Complaints</h1>
                <p className="section-subtitle">
                  Tasks assigned to {activeStaff.userName}
                </p>
              </div>
              <Link href="/admin" className="btn btn-outline btn-sm">
                Open Admin Desk ↗
              </Link>
            </div>

            <div className="toolbar-box">
              <div className="filter-tabs">
                {(["all", "Verified", "In Progress", "Resolved"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`filter-btn ${statusFilter === st ? "active" : ""}`}
                    >
                      {st === "all" ? `All (${staffComplaints.length})` : st}
                    </button>
                  )
                )}
              </div>
              <input
                type="search"
                className="form-control"
                style={{ maxWidth: "320px", padding: "10px 16px" }}
                placeholder="Search assigned tickets..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            {filtered.length === 0 ? (
              <div className="modern-card" style={{ textAlign: "center" }}>
                No assigned complaints match your filter.
              </div>
            ) : (
              <div className="complaints-grid">
                {filtered.map((item) => (
                  <div key={item.complaintID} className="complaint-card">
                    <div>
                      <div className="complaint-card-header">
                        <span className="complaint-id">
                          {formatTicketId(item.complaintID)}
                        </span>
                        <StatusBadge status={item.complaintStatus} />
                      </div>
                      <span className="eyebrow-label">
                        {item.complaintCategory} · {item.studentName}
                      </span>
                      <h3 className="complaint-card-title">
                        {item.complaintTitle}
                      </h3>
                      <p className="complaint-card-desc">
                        {item.complaintDescription}
                      </p>
                    </div>
                    <div className="complaint-card-meta">
                      <span>{formatShortDate(item.complaintDate)}</span>
                      <button
                        type="button"
                        onClick={() => goTo("detail", item.complaintID)}
                        className="btn btn-primary btn-sm"
                      >
                        Open &amp; Update →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* DETAIL & RESOLVE */}
        {view === "detail" && selected && (
          <div className="container" style={{ maxWidth: "960px" }}>
            <button
              type="button"
              onClick={() => goTo("assigned")}
              className="back-btn"
            >
              ← Back to Assigned Complaints
            </button>

            <div className="modern-card" style={{ marginBottom: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "16px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <span className="complaint-id">
                    {formatTicketId(selected.complaintID)}
                  </span>
                  <h1
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "28px",
                      margin: "10px 0 6px",
                    }}
                  >
                    {selected.complaintTitle}
                  </h1>
                  <p style={{ fontSize: "13px", color: "var(--color-slate)" }}>
                    {selected.studentName} ({selected.studentNim ?? "-"}) ·{" "}
                    {selected.complaintLocation} ·{" "}
                    {formatLongDate(selected.complaintDate)}
                  </p>
                </div>
                <StatusBadge status={selected.complaintStatus} large />
              </div>
            </div>

            <div className="detail-grid">
              <div className="modern-card">
                <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
                  Resolution Update
                </h3>
                <p style={{ marginBottom: "20px", lineHeight: 1.65 }}>
                  {selected.complaintDescription}
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setSaving(true);
                    await staffUpdateComplaint({
                      complaintID: selected.complaintID,
                      complaintStatus: resStatus,
                      progressNote: note,
                      resolutionFile: resFile,
                    });
                    setResFile(null);
                    setSaving(false);
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={resStatus}
                      onChange={(e) =>
                        setResStatus(e.target.value as ComplaintStatus)
                      }
                    >
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">
                        Resolved (Mark Complete)
                      </option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Progress Note</label>
                    <textarea
                      className="form-control"
                      rows={4}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Resolution Proof (Optional)
                    </label>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      className="form-control"
                      onChange={(e) =>
                        setResFile(e.target.files?.[0] ?? null)
                      }
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-pill-arrow btn-primary"
                  >
                    <span>
                      {saving ? "Saving..." : "Save Progress / Resolve"}
                    </span>
                    <span className="arrow-circle">→</span>
                  </button>
                </form>
              </div>

              <div className="modern-card">
                <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
                  Evidence Gallery
                </h3>
                {!selected.evidences?.length ? (
                  <p style={{ fontSize: "13px", color: "var(--color-slate)" }}>
                    No attachments uploaded.
                  </p>
                ) : (
                  selected.evidences.map((ev) => (
                    <div key={ev.evidenceID} className="evidence-card">
                      <img
                        src={ev.evidencePath}
                        alt={ev.evidenceName}
                        style={{ cursor: "zoom-in" }}
                        onClick={() => setLightbox(ev.evidencePath)}
                      />
                      <div className="evidence-meta">
                        <span>{ev.evidenceName}</span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setLightbox(ev.evidencePath)}
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* FEEDBACK */}
        {view === "feedback" && (
          <div className="container">
            <div className="section-header">
              <div>
                <h1 className="section-title">Student Feedback</h1>
                <p className="section-subtitle">
                  Ratings and comments on your resolved tickets
                </p>
              </div>
              <div className="modern-card" style={{ padding: "12px 20px" }}>
                Average: <strong style={{ color: "#d97706" }}>★ {avgRating}</strong>
              </div>
            </div>

            {feedbackList.length === 0 ? (
              <div className="modern-card" style={{ textAlign: "center" }}>
                No feedback submitted yet.
              </div>
            ) : (
              <div className="recent-reports-panel">
                {feedbackList.map((c) => (
                  <div key={c.complaintID} className="recent-report-row">
                    <div className="recent-report-main">
                      <div className="recent-report-meta-top">
                        <span className="complaint-id">
                          {formatTicketId(c.complaintID)}
                        </span>
                        <span style={{ color: "#f59e0b", fontWeight: 700 }}>
                          {"★".repeat(c.feedback!.feedbackRating)} (
                          {c.feedback!.feedbackRating}/5)
                        </span>
                        <span className="recent-report-date">
                          {formatLongDate(c.feedback!.feedbackDate)}
                        </span>
                      </div>
                      <h3 className="recent-report-title">
                        {c.complaintTitle}
                      </h3>
                      <p>
                        &ldquo;{c.feedback!.feedbackComment}&rdquo; —{" "}
                        <strong>{c.studentName}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => goTo("detail", c.complaintID)}
                      className="btn btn-secondary btn-sm"
                    >
                      View Ticket →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STAFF PROFILE */}
        {view === "profile" && (
          <div className="container">
            <button
              type="button"
              onClick={() => goTo("overview")}
              className="back-btn"
            >
              ← Back to Overview
            </button>
            <div className="profile-grid">
              <div>
                <div className="profile-card" style={{ marginBottom: "24px" }}>
                  <div className="profile-avatar-large">{initial}</div>
                  <h2 className="profile-name">{activeStaff.userName}</h2>
                  <div className="profile-nim">{activeStaff.staffTitle}</div>
                  <span className="status-badge badge-verified">
                    <span className="status-dot" /> {activeStaff.department}
                  </span>
                </div>

                <div className="modern-card" style={{ padding: "24px" }}>
                  <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
                    Switch Portal
                  </h3>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <Link
                      href="/student"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1 }}
                    >
                      Student Portal ↗
                    </Link>
                    <Link
                      href="/admin"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                    >
                      Admin Portal ↗
                    </Link>
                  </div>
                </div>
              </div>

              <div>
                <div className="modern-card" style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "16px" }}>
                    Update Staff Profile
                  </h3>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await updateProfile({
                        userName: sName,
                        staffTitle: sTitle,
                        department: sDept,
                        faculty: activeStaff.faculty ?? "Campus Operations",
                        studyProgram: sDept,
                      });
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">Full Name</label>
                      <input
                        className="form-control"
                        value={sName}
                        onChange={(e) => setSName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-grid-2">
                      <div className="form-group">
                        <label className="form-label">Role Title</label>
                        <input
                          className="form-control"
                          value={sTitle}
                          onChange={(e) => setSTitle(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Department</label>
                        <input
                          className="form-control"
                          value={sDept}
                          onChange={(e) => setSDept(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Save Staff Profile
                    </button>
                  </form>
                </div>

                <div className="modern-card">
                  <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "16px" }}>
                    Change Password
                  </h3>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (newPass.length < 6 || newPass !== confirmPass) {
                        setFlash({
                          type: "danger",
                          text: "Minimum 6 characters and passwords must match.",
                        });
                        return;
                      }
                      if (await updatePassword(newPass)) {
                        setNewPass("");
                        setConfirmPass("");
                      }
                    }}
                  >
                    <div className="form-grid-2">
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
                    </div>
                    <button type="submit" className="btn btn-secondary btn-sm">
                      Update Password
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {lightbox && (
        <div className="lightbox-backdrop" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="Evidence preview" />
        </div>
      )}

      <Footer />
    </>
  );
}
