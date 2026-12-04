"use client";

import React, { useEffect, useState } from "react";
import { ChangePasswordCard } from "@/components/ui/ChangePasswordCard";
import type { FlashMessage } from "@/store";
import type { AuthenticatedProfile } from "@/types/campuscare";
import type { StaffView } from "./StaffOverviewView";

export function StaffProfileView({
  activeStaff,
  initial,
  onUpdateProfile,
  onUpdatePassword,
  onFlash,
  onNavigate,
}: {
  activeStaff: AuthenticatedProfile;
  initial: string;
  onUpdateProfile: (payload: {
    userName: string;
    staffTitle?: string;
    department?: string;
  }) => Promise<boolean>;
  onUpdatePassword: (newPassword: string) => Promise<boolean>;
  onFlash: (flash: FlashMessage) => void;
  onNavigate: (view: StaffView) => void;
}) {
  const [sName, setSName] = useState(activeStaff.userName);
  const [sTitle, setSTitle] = useState(activeStaff.staffTitle ?? "");
  const [sDept, setSDept] = useState(activeStaff.department ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setSName(activeStaff.userName);
    setSTitle(activeStaff.staffTitle ?? "");
    setSDept(activeStaff.department ?? "");
  }, [activeStaff]);

  return (
    <div className="container">
      <button
        type="button"
        onClick={() => onNavigate("overview")}
        className="back-btn"
      >
        ← Back to Overview
      </button>
      <div className="profile-grid">
        <div>
          <div className="profile-card" style={{ marginBottom: "24px" }}>
            <div className="profile-avatar-large">{initial}</div>
            <h2 className="profile-name">{activeStaff.userName}</h2>
            <div className="profile-nim">{activeStaff.userEmail}</div>
            <span className="status-badge badge-in-progress">
              <span className="status-dot" />{" "}
              {activeStaff.department || "Campus Operations"}
            </span>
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
                if (savingProfile) return;
                setSavingProfile(true);
                await onUpdateProfile({
                  userName: sName,
                  staffTitle: sTitle,
                  department: sDept,
                });
                setSavingProfile(false);
              }}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="staff-full-name">
                  Full Name
                </label>
                <input
                  id="staff-full-name"
                  className="form-control"
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  required
                />
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="staff-role-title">
                    Role Title
                  </label>
                  <input
                    id="staff-role-title"
                    className="form-control"
                    value={sTitle}
                    onChange={(e) => setSTitle(e.target.value)}
                    placeholder="e.g. Facilities Maintenance"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="staff-department">
                    Department
                  </label>
                  <input
                    id="staff-department"
                    className="form-control"
                    value={sDept}
                    onChange={(e) => setSDept(e.target.value)}
                    placeholder="e.g. Facilities"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="btn btn-primary btn-sm"
              >
                {savingProfile ? "Saving..." : "Save Staff Profile"}
              </button>
            </form>
          </div>

          <ChangePasswordCard
            idPrefix="staff"
            onUpdatePassword={onUpdatePassword}
            onFlash={onFlash}
          />
        </div>
      </div>
    </div>
  );
}
