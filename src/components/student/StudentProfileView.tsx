"use client";

import React, { useEffect, useState } from "react";
import { ChangePasswordCard } from "@/components/ui/ChangePasswordCard";
import type { FlashMessage } from "@/store";
import type { AuthenticatedProfile } from "@/types/campuscare";
import type { StudentView } from "./StudentHomeView";

export function StudentProfileView({
  currentUser,
  initial,
  onUpdateProfile,
  onUpdatePassword,
  onFlash,
  onNavigate,
}: {
  currentUser: AuthenticatedProfile;
  initial: string;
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
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (savingProfile) return;
                setSavingProfile(true);
                await onUpdateProfile({
                  userName: pName,
                  studentNim: pNim,
                  faculty: pFaculty,
                  studyProgram: pProgram,
                });
                setSavingProfile(false);
              }}
            >
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="stu-full-name">
                    Full Name
                  </label>
                  <input
                    id="stu-full-name"
                    className="form-control"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="stu-nim">
                    Student ID (NIM)
                  </label>
                  <input
                    id="stu-nim"
                    className="form-control"
                    value={pNim}
                    onChange={(e) => setPNim(e.target.value)}
                    placeholder="e.g. 2201010199"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="stu-faculty">
                    Faculty
                  </label>
                  <input
                    id="stu-faculty"
                    className="form-control"
                    value={pFaculty}
                    onChange={(e) => setPFaculty(e.target.value)}
                    placeholder="e.g. Information Technology & Science"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="stu-program">
                    Study Program
                  </label>
                  <input
                    id="stu-program"
                    className="form-control"
                    value={pProgram}
                    onChange={(e) => setPProgram(e.target.value)}
                    placeholder="e.g. Information Systems"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="btn btn-primary btn-sm"
              >
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>

          <ChangePasswordCard
            idPrefix="stu"
            onUpdatePassword={onUpdatePassword}
            onFlash={onFlash}
          />
        </div>
      </div>
    </div>
  );
}
