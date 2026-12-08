"use client";

import React, { useEffect, useState } from "react";
import { ChangePasswordCard } from "@/components/ui/ChangePasswordCard";
import {
  getMissingStudentProfileFields,
  validateStudentProfileFields,
} from "@/lib/auth/validation";
import type { FlashMessage } from "@/store";
import type { AuthenticatedProfile } from "@/types/campuscare";
import type { StudentView } from "./StudentHomeView";

export function StudentProfileView({
  currentUser,
  initial,
  isAdminPreview = false,
  onUpdateProfile,
  onUpdatePassword,
  onFlash,
  onNavigate,
}: {
  currentUser: AuthenticatedProfile;
  initial: string;
  isAdminPreview?: boolean;
  onUpdateProfile: (payload: {
    userName: string;
    studentNim?: string;
    faculty?: string;
    studyProgram?: string;
  }) => Promise<boolean>;
  onUpdatePassword: (newPassword: string) => Promise<boolean>;
  onFlash: (flash: FlashMessage) => void;
  onNavigate: (view: StudentView) => void;
}) {
  const [pName, setPName] = useState(currentUser.userName);
  const [pNim, setPNim] = useState(currentUser.studentNim ?? "");
  const [pFaculty, setPFaculty] = useState(currentUser.faculty ?? "");
  const [pProgram, setPProgram] = useState(currentUser.studyProgram ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setPName(currentUser.userName);
    setPNim(currentUser.studentNim ?? "");
    setPFaculty(currentUser.faculty ?? "");
    setPProgram(currentUser.studyProgram ?? "");
  }, [currentUser]);

  const year = new Date().getFullYear();
  const missingFields = isAdminPreview
    ? []
    : getMissingStudentProfileFields(currentUser);

  return (
    <div className="container">
      <button
        type="button"
        onClick={() => onNavigate("home")}
        className="back-btn"
      >
        ← Back to Home
      </button>

      <div className="profile-grid">
        <div>
          <div className="profile-card" style={{ marginBottom: "24px" }}>
            <div className="profile-avatar-large">{initial}</div>
            <h2 className="profile-name">{currentUser.userName}</h2>
            <div className="profile-nim">{currentUser.userEmail}</div>
            {currentUser.studentNim && (
              <div
                style={{
                  fontSize: "13px",
                  color: "var(--color-slate)",
                  marginBottom: "10px",
                }}
              >
                NIM: {currentUser.studentNim}
              </div>
            )}
            <span className="status-badge badge-resolved">
              <span className="status-dot" /> Active Student
            </span>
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
                <strong>{pFaculty || "Not set"}</strong>
              </div>
              <div>
                <span className="eyebrow-label">Study Program</span>
                <strong>{pProgram || "Not set"}</strong>
              </div>
            </div>
          </div>

          <div className="modern-card" style={{ marginBottom: "24px" }}>
            <h3 style={{ fontFamily: "var(--font-serif)", marginBottom: "16px" }}>
              Update Student Information
            </h3>
            {missingFields.length > 0 && (
              <div
                className="alert alert-danger"
                style={{ marginBottom: "16px", fontSize: "13px" }}
              >
                Please complete your required academic profile fields:{" "}
                <strong>{missingFields.join(", ")}</strong>.
              </div>
            )}
            {isAdminPreview && (
              <div
                className="alert alert-info"
                style={{ marginBottom: "16px", fontSize: "13px" }}
              >
                Admin Preview Mode is read-only. Profile editing and password
                updates are disabled.
              </div>
            )}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (isAdminPreview || savingProfile) return;
                const check = validateStudentProfileFields({
                  fullName: pName,
                  studentNim: pNim,
                  faculty: pFaculty,
                  studyProgram: pProgram,
                });
                if (!check.ok) {
                  onFlash({ type: "danger", text: check.error });
                  return;
                }
                setSavingProfile(true);
                await onUpdateProfile({
                  userName: check.values.fullName,
                  studentNim: check.values.studentNim,
                  faculty: check.values.faculty,
                  studyProgram: check.values.studyProgram,
                });
                setSavingProfile(false);
              }}
            >
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="stu-full-name">
                    Full Name <span className="required-star">*</span>
                  </label>
                  <input
                    id="stu-full-name"
                    className="form-control"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    disabled={isAdminPreview}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="stu-nim">
                    Student ID (NIM) <span className="required-star">*</span>
                  </label>
                  <input
                    id="stu-nim"
                    className="form-control"
                    value={pNim}
                    onChange={(e) => setPNim(e.target.value)}
                    placeholder="e.g. 2201010199"
                    disabled={isAdminPreview}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="stu-faculty">
                    Faculty <span className="required-star">*</span>
                  </label>
                  <input
                    id="stu-faculty"
                    className="form-control"
                    value={pFaculty}
                    onChange={(e) => setPFaculty(e.target.value)}
                    placeholder="e.g. Information Technology & Science"
                    disabled={isAdminPreview}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="stu-program">
                    Study Program <span className="required-star">*</span>
                  </label>
                  <input
                    id="stu-program"
                    className="form-control"
                    value={pProgram}
                    onChange={(e) => setPProgram(e.target.value)}
                    placeholder="e.g. Information Systems"
                    disabled={isAdminPreview}
                    required
                  />
                </div>
              </div>
              {!isAdminPreview && (
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn btn-primary btn-sm"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              )}
            </form>
          </div>

          {!isAdminPreview && (
            <ChangePasswordCard
              idPrefix="stu"
              onUpdatePassword={onUpdatePassword}
              onFlash={onFlash}
            />
          )}
        </div>
      </div>
    </div>
  );
}
