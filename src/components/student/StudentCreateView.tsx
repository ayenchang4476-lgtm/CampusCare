"use client";

import React, { useEffect, useRef, useState } from "react";
import { validateEvidenceFile } from "@/lib/supabase/campuscare";
import type { FlashMessage } from "@/store";
import type {
  AuthenticatedProfile,
  ComplaintCategory,
  ComplaintLocation,
} from "@/types/campuscare";
import type { StudentView } from "./StudentHomeView";

export function StudentCreateView({
  currentUser,
  activeCategories,
  activeLocations,
  dataLoading,
  isAdminPreview = false,
  onSubmitComplaint,
  onFlash,
  onNavigate,
}: {
  currentUser: AuthenticatedProfile;
  activeCategories: ComplaintCategory[];
  activeLocations: ComplaintLocation[];
  dataLoading: boolean;
  isAdminPreview?: boolean;
  onSubmitComplaint: (payload: {
    categoryId: number;
    locationId: number;
    complaintTitle: string;
    complaintDescription: string;
    evidenceFile: File | null;
  }) => Promise<{ ok: boolean; complaintId?: number; error?: string }>;
  onFlash: (flash: FlashMessage) => void;
  onNavigate: (view: StudentView, complaintId?: number) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [categoryId, setCategoryId] = useState<string>("");
  const [locationId, setLocationId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!categoryId && activeCategories.length > 0) {
      setCategoryId(String(activeCategories[0].category_id));
    }
  }, [activeCategories, categoryId]);

  useEffect(() => {
    if (!locationId && activeLocations.length > 0) {
      setLocationId(String(activeLocations[0].location_id));
    }
  }, [activeLocations, locationId]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const pickFile = (picked: File | null) => {
    if (isAdminPreview || !picked) return;
    const validation = validateEvidenceFile(picked);
    if (!validation.ok) {
      onFlash({ type: "danger", text: validation.error });
      return;
    }
    setFile(picked);
    setPreview(
      picked.type.startsWith("image/") ? URL.createObjectURL(picked) : null
    );
  };

  const clearFile = () => {
    if (isAdminPreview) return;
    setFile(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="container" style={{ maxWidth: "840px" }}>
      <button
        type="button"
        onClick={() => onNavigate("home")}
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

        {isAdminPreview && (
          <div
            className="alert alert-info"
            style={{ marginBottom: "18px", fontSize: "13px" }}
          >
            Admin Preview Mode is read-only. Submitting new student complaints
            and uploading evidence are disabled.
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (isAdminPreview || submitting) return;
            if (!categoryId || !locationId) {
              onFlash({
                type: "danger",
                text: "Please select both a complaint category and a location.",
              });
              return;
            }
            if (!title.trim() || !description.trim()) {
              onFlash({
                type: "danger",
                text: "Please enter a complaint title and description.",
              });
              return;
            }

            setSubmitting(true);
            const res = await onSubmitComplaint({
              categoryId: Number(categoryId),
              locationId: Number(locationId),
              complaintTitle: title,
              complaintDescription: description,
              evidenceFile: file,
            });
            setSubmitting(false);

            if (res.ok) {
              setTitle("");
              setDescription("");
              clearFile();
              if (res.complaintId) {
                onNavigate("detail", res.complaintId);
              } else {
                onNavigate("history");
              }
            }
          }}
        >
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="cmp-category">
                Complaint Category
              </label>
              <select
                id="cmp-category"
                className="form-select"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                disabled={isAdminPreview || activeCategories.length === 0}
              >
                {activeCategories.length === 0 ? (
                  <option value="">
                    {dataLoading
                      ? "Loading categories..."
                      : "No active categories available"}
                  </option>
                ) : (
                  activeCategories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.category_name}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cmp-location">
                Campus Location
              </label>
              <select
                id="cmp-location"
                className="form-select"
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                required
                disabled={isAdminPreview || activeLocations.length === 0}
              >
                {activeLocations.length === 0 ? (
                  <option value="">
                    {dataLoading
                      ? "Loading locations..."
                      : "No active locations available"}
                  </option>
                ) : (
                  activeLocations.map((l) => (
                    <option key={l.location_id} value={l.location_id}>
                      {l.location_name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cmp-title">
              Complaint Title
            </label>
            <input
              id="cmp-title"
              className="form-control"
              placeholder="Brief summary of the issue"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isAdminPreview}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cmp-desc">
              Full Description &amp; Details
            </label>
            <textarea
              id="cmp-desc"
              className="form-control"
              rows={4}
              placeholder="Describe the issue and impact..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isAdminPreview}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Upload Supporting Proof</label>
            <div
              role="button"
              tabIndex={isAdminPreview ? -1 : 0}
              aria-disabled={isAdminPreview}
              aria-label="Upload supporting proof file"
              className={`upload-dropzone ${dragging ? "dragover" : ""}`}
              style={
                isAdminPreview
                  ? { opacity: 0.6, cursor: "not-allowed" }
                  : undefined
              }
              onClick={() => {
                if (!isAdminPreview) fileRef.current?.click();
              }}
              onKeyDown={(e) => {
                if (isAdminPreview) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                if (isAdminPreview) return;
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                if (isAdminPreview) return;
                pickFile(e.dataTransfer.files?.[0] ?? null);
              }}
            >
              <input
                ref={fileRef}
                type="file"
                accept="image/png, image/jpeg, image/webp, application/pdf"
                disabled={isAdminPreview}
                style={{ display: "none" }}
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              />
              <div className="upload-text">
                <h4>Click to choose a file or drag &amp; drop here</h4>
                <p>PNG, JPG, WEBP, or PDF (Max 10MB)</p>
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
                  <div style={{ minWidth: 0 }}>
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
              onClick={() => onNavigate("home")}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isAdminPreview ||
                submitting ||
                activeCategories.length === 0 ||
                activeLocations.length === 0
              }
              className="btn-pill-arrow btn-primary btn-lg"
            >
              <span>
                {isAdminPreview
                  ? "Disabled in Preview Mode"
                  : submitting
                  ? "Submitting..."
                  : "Submit Complaint"}
              </span>
              <span className="arrow-circle">→</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
