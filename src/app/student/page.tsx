"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  COMPLAINT_CATEGORIES,
  ComplaintStatus,
  FlashBanner,
  Footer,
  formatLongDate,
  formatShortDate,
  formatTicketId,
  StatusBadge,
  useCampusCare,
} from "@/store";

type StudentView = "home" | "create" | "history" | "detail" | "profile";
type FilterOption = "all" | ComplaintStatus;

const RATING_LABELS: Record<number, string> = {
  1: "1/5 - Very Poor",
  2: "2/5 - Unsatisfactory",
  3: "3/5 - Satisfactory",
  4: "4/5 - Good",
  5: "5/5 - Excellent!",
};

export default function StudentPortalPage() {
  const router = useRouter();
  const {
    isReady,
    currentUser,
    studentAccounts,
    complaints,
    logout,
    switchAccount,
    updateProfile,
    updatePassword,
    submitComplaint,
    simulateStatus,
    submitFeedback,
    getComplaintById,
    setFlash,
  } = useCampusCare();

  const [view, setView] = useState<StudentView>("home");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Create form
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<string>(COMPLAINT_CATEGORIES[0]);
  const [location, setLocation] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // History
  const [statusFilter, setStatusFilter] = useState<FilterOption>("all");
  const [query, setQuery] = useState("");

  // Feedback
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");

  // Profile
  const [pName, setPName] = useState("");
  const [pNim, setPNim] = useState("");
  const [pFaculty, setPFaculty] = useState("");
  const [pProgram, setPProgram] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  useEffect(() => {
    if (isReady && !currentUser) router.replace("/login");
  }, [isReady, currentUser, router]);

  useEffect(() => {
    if (!currentUser) return;
    setPName(currentUser.userName);
    setPNim(currentUser.studentNim ?? "");
    setPFaculty(currentUser.faculty ?? "Information Technology & Science");
    setPProgram(currentUser.studyProgram ?? "Information Systems");
  }, [currentUser]);

  const totalC = complaints.length;
  const pendingC = complaints.filter(
    (c) => c.complaintStatus === "Pending"
  ).length;
  const activeC = complaints.filter((c) =>
    ["Verified", "In Progress"].includes(c.complaintStatus)
  ).length;
  const resolvedC = complaints.filter(
    (c) => c.complaintStatus === "Resolved"
  ).length;

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/[^0-9]/g, "");
    return complaints.filter((item) => {
      if (statusFilter !== "all" && item.complaintStatus !== statusFilter)
        return false;
      if (!q) return true;
      return (
        item.complaintTitle.toLowerCase().includes(q) ||
        item.complaintDescription.toLowerCase().includes(q) ||
        item.complaintCategory.toLowerCase().includes(q) ||
        (digits.length > 0 && item.complaintID === Number(digits))
      );
    });
  }, [complaints, statusFilter, query]);

  const activeComplaint = selectedId ? getComplaintById(selectedId) : null;

  const goTo = (next: StudentView, id?: number) => {
    if (id !== undefined) {
      setSelectedId(id);
      setComment("");
      setRating(5);
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pickFile = (picked: File | null) => {
    if (!picked) return;
    if (picked.size > 5 * 1024 * 1024) return alert("Maximum file size is 5MB.");
    setFile(picked);
    setPreview(picked.type.startsWith("image/") ? URL.createObjectURL(picked) : null);
  };

  const clearFile = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  if (!isReady || !currentUser) {
    return (
      <div className="loading-screen">
        Loading CampusCare Student Portal...
      </div>
    );
  }

  const firstName = currentUser.userName.split(" ")[0] || "Student";
  const initial = firstName.charAt(0).toUpperCase();
  const year = new Date().getFullYear();

  return (
    <>
      <header className="header-wrapper">
        <div className="floating-navbar container">
          <button
            type="button"
            onClick={() => goTo("home")}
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
              <span className="brand-subtitle">Student Portal</span>
            </div>
          </button>

          <nav aria-label="Main navigation">
            <ul className="nav-links">
              {(
                [
                  { id: "home", label: "Home" },
                  { id: "create", label: "Submit Complaint" },
                  { id: "history", label: "History & Status" },
                ] as const
              ).map((nav) => (
                <li key={nav.id}>
                  <button
                    type="button"
                    onClick={() => goTo(nav.id)}
                    className={`nav-link ${
                      view === nav.id ||
                      (nav.id === "history" && view === "detail")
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
        {/* HOME */}
        {view === "home" && (
          <div className="container">
            <section className="hero-card">
              <div style={{ position: "relative", zIndex: 2, maxWidth: "660px" }}>
                <div className="hero-tag">CampusCare Student Support Portal</div>
                <h1 className="hero-title">
                  Your Voice Shapes a Better Campus Experience.
                </h1>
                <p className="hero-desc">
                  Report facility issues, academic service delays, or campus
                  environment concerns. Every submission is tracked
                  transparently and resolved measurably by campus staff.
                </p>
                <div className="hero-actions">
                  <button
                    type="button"
                    onClick={() => goTo("create")}
                    className="btn-pill-arrow btn-light"
                  >
                    <span>Submit Complaint Now</span>
                    <span className="arrow-circle">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo("history")}
                    className="btn-pill-arrow btn-glass"
                  >
                    <span>Track Report Status</span>
                    <span className="arrow-circle">↗</span>
                  </button>
                </div>
              </div>
              <div className="hero-emblem" aria-hidden="true">
                <svg
                  width="72"
                  height="72"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </div>
            </section>

            {/* Full-Width Your Report Activity */}
            <section className="report-activity-section">
              <div className="report-activity-card">
                <div className="report-activity-header">
                  <span>Your Report Activity</span>
                  <span className="live-pill">
                    <span className="live-pill-dot" />
                    LIVE OVERVIEW
                  </span>
                </div>
                <div className="activity-stats-grid">
                  {[
                    {
                      n: totalC,
                      label: "Total Complaints",
                      color: "var(--color-midnight)",
                    },
                    { n: pendingC, label: "Pending Review", color: "#d97706" },
                    { n: activeC, label: "Active Work", color: "#0284c7" },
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

            {/* Quick Action */}
            <section className="section">
              <div className="quick-action-card">
                <div style={{ maxWidth: "620px" }}>
                  <span className="eyebrow-label">
                    Student Service Desk — Quick Action
                  </span>
                  <h3
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "24px",
                      margin: "6px 0 8px",
                    }}
                  >
                    Experiencing an Issue or Broken Facility Today?
                  </h3>
                  <p style={{ fontSize: "14px", color: "var(--color-slate)" }}>
                    Submit a new report with supporting evidence photos, or open
                    your complaint history to check staff progress.
                  </p>
                </div>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => goTo("create")}
                    className="btn-pill-arrow btn-primary"
                  >
                    <span>Submit a Complaint</span>
                    <span className="arrow-circle">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo("history")}
                    className="btn btn-secondary"
                  >
                    Check History Only
                  </button>
                </div>
              </div>
            </section>

            {/* Unified Vertical List: Your Recent Reports */}
            <section className="section">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Your Recent Reports</h2>
                  <p className="section-subtitle">
                    Monitor the latest updates on complaints you have submitted
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goTo("history")}
                  className="btn btn-outline btn-sm"
                >
                  View All Reports ({totalC}) →
                </button>
              </div>

              {complaints.length === 0 ? (
                <div
                  className="modern-card"
                  style={{ textAlign: "center", padding: "48px 24px" }}
                >
                  <h3>No Complaints Yet</h3>
                  <p
                    style={{
                      color: "var(--color-slate)",
                      margin: "8px auto 20px",
                    }}
                  >
                    Submit your first campus report to get started.
                  </p>
                  <button
                    type="button"
                    onClick={() => goTo("create")}
                    className="btn btn-primary"
                  >
                    Submit Complaint
                  </button>
                </div>
              ) : (
                <div className="recent-reports-panel">
                  {complaints.slice(0, 3).map((item) => (
                    <div key={item.complaintID} className="recent-report-row">
                      <div className="recent-report-main">
                        <div className="recent-report-meta-top">
                          <span className="complaint-id">
                            {formatTicketId(item.complaintID)}
                          </span>
                          <span className="recent-report-category">
                            {item.complaintCategory}
                          </span>
                          <span style={{ color: "var(--color-muted)" }}>•</span>
                          <span className="recent-report-date">
                            {formatShortDate(item.complaintDate)}
                          </span>
                        </div>
                        <h3 className="recent-report-title">
                          {item.complaintTitle}
                        </h3>
                        <p className="recent-report-desc">
                          {item.complaintDescription}
                        </p>
                        {item.complaintStatus === "Resolved" &&
                          !item.feedback && (
                            <div className="resolved-pill">
                              <span>⭐ Resolved!</span>
                              <button
                                type="button"
                                onClick={() => goTo("detail", item.complaintID)}
                                style={{
                                  fontWeight: 700,
                                  color: "#047857",
                                  background: "none",
                                  border: "none",
                                  cursor: "pointer",
                                }}
                              >
                                Give Feedback →
                              </button>
                            </div>
                          )}
                      </div>

                      <div className="recent-report-actions">
                        <StatusBadge status={item.complaintStatus} />
                        <button
                          type="button"
                          onClick={() => goTo("detail", item.complaintID)}
                          className="btn btn-secondary btn-sm"
                        >
                          Status Details →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 4-Step Workflow */}
            <section className="section">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Complaint Handling Workflow</h2>
                  <p className="section-subtitle">
                    From uploading evidence to resolution and service feedback
                  </p>
                </div>
              </div>
              <div className="workflow-grid">
                {[
                  [
                    "Submit Complaint",
                    "Fill out the complaint form and select a category.",
                  ],
                  [
                    "Upload Proof",
                    "Attach supporting photos or documents for verification.",
                  ],
                  [
                    "Staff Resolution",
                    "Assigned staff handle repairs and update progress.",
                  ],
                  [
                    "Service Feedback",
                    "Rate your satisfaction from 1–5 stars after completion.",
                  ],
                ].map(([t, d], i) => (
                  <div
                    key={t}
                    className="modern-card"
                    style={{ padding: "24px" }}
                  >
                    <div className="step-circle">{i + 1}</div>
                    <h4
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "18px",
                        marginBottom: "6px",
                      }}
                    >
                      {t}
                    </h4>
                    <p
                      style={{ fontSize: "13px", color: "var(--color-slate)" }}
                    >
                      {d}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* CREATE COMPLAINT */}
        {view === "create" && (
          <div className="container" style={{ maxWidth: "840px" }}>
            <button
              type="button"
              onClick={() => goTo("home")}
              className="back-btn"
            >
              ← Back to Home
            </button>
            <div className="modern-card">
              <span className="eyebrow-label">New Student Report</span>
              <h1
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "30px",
                  marginBottom: "18px",
                }}
              >
                Submit Your Complaint
              </h1>

              <div className="reporter-box">
                <div>
                  <span className="eyebrow-label">Reporter</span>
                  <strong>{currentUser.userName}</strong>
                </div>
                <div>
                  <span className="eyebrow-label">Student ID</span>
                  <strong>{currentUser.studentNim ?? "-"}</strong>
                </div>
                <div>
                  <span className="eyebrow-label">Email</span>
                  <span>{currentUser.userEmail}</span>
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSubmitting(true);
                  const created = await submitComplaint({
                    complaintCategory: category,
                    complaintLocation: location,
                    complaintTitle: title,
                    complaintDescription: description,
                    evidenceFile: file,
                  });
                  setSubmitting(false);
                  if (created) {
                    setTitle("");
                    setLocation("");
                    setDescription("");
                    clearFile();
                    goTo("history");
                  }
                }}
              >
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Complaint Category</label>
                    <select
                      className="form-select"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {COMPLAINT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Building / Room Location
                    </label>
                    <input
                      className="form-control"
                      placeholder="e.g. Science Building - Lab 3"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Complaint Title</label>
                  <input
                    className="form-control"
                    placeholder="Brief summary of the issue"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Full Description &amp; Details
                  </label>
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder="Describe the issue and impact..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Upload Supporting Proof</label>
                  <div
                    className={`upload-dropzone ${dragging ? "dragover" : ""}`}
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      pickFile(e.dataTransfer.files?.[0] ?? null);
                    }}
                  >
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png, image/jpeg, image/webp, application/pdf"
                      style={{ display: "none" }}
                      onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                    />
                    <div className="upload-text">
                      <h4>Click to choose a photo or drag &amp; drop here</h4>
                      <p>PNG, JPG, WEBP, or PDF (Max 5MB)</p>
                    </div>
                  </div>
                  {file && (
                    <div className="file-preview-card">
                      <div className="preview-info">
                        {preview && (
                          <img
                            src={preview}
                            alt="Preview"
                            className="preview-thumb"
                          />
                        )}
                        <div>
                          <div className="preview-name">{file.name}</div>
                          <div className="preview-size">
                            {(file.size / 1024).toFixed(1)} KB
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearFile}
                        className="btn btn-danger btn-sm"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => goTo("home")}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-pill-arrow btn-primary btn-lg"
                  >
                    <span>
                      {submitting ? "Submitting..." : "Submit Complaint"}
                    </span>
                    <span className="arrow-circle">→</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* HISTORY */}
        {view === "history" && (
          <div className="container">
            <div className="section-header">
              <div>
                <h1 className="section-title">Complaint History</h1>
                <p className="section-subtitle">
                  Track status updates across all your submitted complaints
                </p>
              </div>
              <button
                type="button"
                onClick={() => goTo("create")}
                className="btn-pill-arrow btn-primary"
              >
                <span>New Complaint</span>
                <span className="arrow-circle">→</span>
              </button>
            </div>

            <div className="toolbar-box">
              <div className="filter-tabs">
                {(
                  ["all", "Pending", "Verified", "In Progress", "Resolved"] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`filter-btn ${statusFilter === st ? "active" : ""}`}
                  >
                    {st === "all" ? `All (${totalC})` : st}
                  </button>
                ))}
              </div>
              <input
                className="form-control"
                style={{ maxWidth: "320px", padding: "10px 16px" }}
                placeholder="Search title or #ID..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            {filteredHistory.length === 0 ? (
              <div className="modern-card" style={{ textAlign: "center" }}>
                <h3>No Complaints Found</h3>
                <p style={{ color: "var(--color-slate)", marginTop: "6px" }}>
                  Try another keyword or status filter.
                </p>
              </div>
            ) : (
              <div className="complaints-grid">
                {filteredHistory.map((item) => (
                  <div key={item.complaintID} className="complaint-card">
                    <div>
                      <div className="complaint-card-header">
                        <span className="complaint-id">
                          {formatTicketId(item.complaintID)}
                        </span>
                        <StatusBadge status={item.complaintStatus} />
                      </div>
                      <span className="eyebrow-label">
                        {item.complaintCategory}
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
                        View Status →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* DETAIL & FEEDBACK */}
        {view === "detail" && activeComplaint && (
          <div className="container" style={{ maxWidth: "960px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "20px",
              }}
            >
              <button
                type="button"
                onClick={() => goTo("history")}
                className="back-btn"
                style={{ marginBottom: 0 }}
              >
                ← Back to History
              </button>
              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "12px", fontWeight: 700 }}>
                  ⚡ Test Status:
                </span>
                {(
                  ["Pending", "Verified", "In Progress", "Resolved"] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      simulateStatus(activeComplaint.complaintID, st)
                    }
                    className={`btn btn-sm ${
                      activeComplaint.complaintStatus === st
                        ? "btn-primary"
                        : "btn-secondary"
                    }`}
                    style={{ padding: "3px 10px", fontSize: "11px" }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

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
                    {formatTicketId(activeComplaint.complaintID)}
                  </span>{" "}
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "var(--color-slate)",
                      marginLeft: "8px",
                    }}
                  >
                    {activeComplaint.complaintCategory}
                  </span>
                  <h1
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "28px",
                      margin: "10px 0 6px",
                    }}
                  >
                    {activeComplaint.complaintTitle}
                  </h1>
                  <p style={{ fontSize: "13px", color: "var(--color-slate)" }}>
                    {formatLongDate(activeComplaint.complaintDate)} ·{" "}
                    {activeComplaint.complaintLocation}
                  </p>
                </div>
                <StatusBadge status={activeComplaint.complaintStatus} large />
              </div>
            </div>

            {(() => {
              const st = activeComplaint.complaintStatus;
              const pW =
                st === "Resolved"
                  ? "100%"
                  : st === "In Progress"
                  ? "60%"
                  : st === "Verified"
                  ? "38%"
                  : "15%";
              return (
                <div className="status-tracker-card">
                  <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "20px" }}>
                    Progress Tracking
                  </h3>
                  <div className="timeline-steps">
                    <div
                      className="timeline-progress-bar"
                      style={{ width: pW }}
                    />
                    <div
                      className={`timeline-step ${
                        st === "Pending" ? "current" : "completed"
                      }`}
                    >
                      <div className="step-node">✓</div>
                      <div className="step-title">Submitted</div>
                      <div className="step-desc">
                        {formatShortDate(activeComplaint.complaintDate)}
                      </div>
                    </div>
                    <div
                      className={`timeline-step ${
                        st === "Resolved"
                          ? "completed"
                          : st === "Pending"
                          ? ""
                          : "current"
                      }`}
                    >
                      <div className="step-node">
                        {st === "Resolved" ? "✓" : "2"}
                      </div>
                      <div className="step-title">Handled by Staff</div>
                      <div className="step-desc">
                        {activeComplaint.staffName ?? "Awaiting Assignment"}
                      </div>
                    </div>
                    <div
                      className={`timeline-step ${
                        st === "Resolved" ? "completed" : ""
                      }`}
                    >
                      <div className="step-node">
                        {st === "Resolved" ? "✓" : "3"}
                      </div>
                      <div className="step-title">Resolved</div>
                      <div className="step-desc">
                        {activeComplaint.resolvedDate
                          ? formatShortDate(activeComplaint.resolvedDate)
                          : "In Queue"}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="detail-grid">
              <div className="modern-card">
                <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
                  Complaint Details
                </h3>
                <p style={{ marginBottom: "20px", lineHeight: 1.65 }}>
                  {activeComplaint.complaintDescription}
                </p>
                <div className="reporter-box" style={{ marginBottom: 0 }}>
                  <div>
                    <span className="eyebrow-label">Assigned Staff</span>
                    <strong>
                      {activeComplaint.staffName ?? "Pending assignment"}
                    </strong>
                    {activeComplaint.staffProgressNote && (
                      <p style={{ fontSize: "13px", marginTop: "6px" }}>
                        <strong>Update:</strong>{" "}
                        {activeComplaint.staffProgressNote}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="modern-card">
                <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "12px" }}>
                  Evidence Attachments
                </h3>
                {!activeComplaint.evidences?.length ? (
                  <p style={{ fontSize: "13px", color: "var(--color-slate)" }}>
                    No evidence attached.
                  </p>
                ) : (
                  activeComplaint.evidences.map((ev) => (
                    <div key={ev.evidenceID} className="evidence-card">
                      <img src={ev.evidencePath} alt={ev.evidenceName} />
                      <div className="evidence-meta">
                        <span>{ev.evidenceName}</span>
                        <a
                          href={ev.evidencePath}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: "4px 10px", fontSize: "11px" }}
                        >
                          Open →
                        </a>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {activeComplaint.complaintStatus === "Resolved" && (
              <div className="modern-card" style={{ border: "2px solid #bbf7d0" }}>
                <h2 style={{ fontFamily: "var(--font-serif)", marginBottom: "8px" }}>
                  Service Satisfaction Feedback
                </h2>
                {activeComplaint.feedback ? (
                  <div className="feedback-saved">
                    <div style={{ fontSize: "24px", color: "#f59e0b" }}>
                      {"★".repeat(activeComplaint.feedback.feedbackRating)}
                      {"☆".repeat(5 - activeComplaint.feedback.feedbackRating)}
                    </div>
                    <p style={{ margin: "10px 0 16px" }}>
                      &ldquo;{activeComplaint.feedback.feedbackComment}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => goTo("home")}
                      className="btn btn-secondary btn-sm"
                    >
                      Back to Home
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await submitFeedback(
                        activeComplaint.complaintID,
                        rating,
                        comment
                      );
                    }}
                  >
                    <div className="star-rating-row">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRating(s)}
                          onMouseEnter={() => setHoverRating(s)}
                          onMouseLeave={() => setHoverRating(0)}
                          className={`star-btn ${
                            s <= (hoverRating || rating) ? "active" : ""
                          }`}
                        >
                          ★
                        </button>
                      ))}
                      <span style={{ fontSize: "13px", color: "#d97706" }}>
                        {RATING_LABELS[hoverRating || rating]}
                      </span>
                    </div>
                    <div className="form-group">
                      <textarea
                        className="form-control"
                        rows={3}
                        placeholder="Write your feedback..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-pill-arrow btn-primary"
                    >
                      <span>Submit Feedback</span>
                      <span className="arrow-circle">→</span>
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* PROFILE & SWITCH ACCOUNT */}
        {view === "profile" && (
          <div className="container">
            <button
              type="button"
              onClick={() => goTo("home")}
              className="back-btn"
            >
              ← Back to Home
            </button>

            <div className="profile-grid">
              <div>
                <div className="profile-card" style={{ marginBottom: "24px" }}>
                  <div className="profile-avatar-large">{initial}</div>
                  <h2 className="profile-name">{currentUser.userName}</h2>
                  <div className="profile-nim">
                    Student ID: {currentUser.studentNim ?? "-"}
                  </div>
                  <span className="status-badge badge-resolved">
                    <span className="status-dot" /> Active Student
                  </span>
                </div>

                <div className="modern-card" style={{ padding: "24px" }}>
                  <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "14px" }}>
                    Switch Account
                  </h3>
                  {studentAccounts.map((st) => {
                    const isAct = st.userID === currentUser.userID;
                    return (
                      <div
                        key={st.userID}
                        className={`account-switch-item ${isAct ? "active" : ""}`}
                      >
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: 700 }}>
                            {st.userName}
                          </div>
                          <div
                            style={{
                              fontSize: "11px",
                              color: "var(--color-slate)",
                            }}
                          >
                            {st.studentNim}
                          </div>
                        </div>
                        {isAct ? (
                          <span className="status-badge badge-resolved">
                            Active
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => switchAccount(st.userID)}
                            className="btn btn-secondary btn-sm"
                          >
                            Switch →
                          </button>
                        )}
                      </div>
                    );
                  })}

                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginTop: "16px",
                    }}
                  >
                    <Link
                      href="/staff"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1 }}
                    >
                      Staff Portal ↗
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
                  <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "14px" }}>
                    Academic Overview ({year}/{year + 1})
                  </h3>
                  <div className="form-grid-2">
                    <div>
                      <span className="eyebrow-label">Faculty</span>
                      <strong>{pFaculty}</strong>
                    </div>
                    <div>
                      <span className="eyebrow-label">Study Program</span>
                      <strong>{pProgram}</strong>
                    </div>
                  </div>
                </div>

                <div className="modern-card" style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "16px" }}>
                    Update Student Information
                  </h3>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await updateProfile({
                        userName: pName,
                        studentNim: pNim,
                        faculty: pFaculty,
                        studyProgram: pProgram,
                      });
                    }}
                  >
                    <div className="form-grid-2">
                      <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input
                          className="form-control"
                          value={pName}
                          onChange={(e) => setPName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Student ID (NIM)</label>
                        <input
                          className="form-control"
                          value={pNim}
                          onChange={(e) => setPNim(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Faculty</label>
                        <input
                          className="form-control"
                          value={pFaculty}
                          onChange={(e) => setPFaculty(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Study Program</label>
                        <input
                          className="form-control"
                          value={pProgram}
                          onChange={(e) => setPProgram(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Save Changes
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

      <Footer />
    </>
  );
}
