"use client";

import React, { useEffect, useState } from "react";
import { ChangePasswordCard } from "@/components/ui/ChangePasswordCard";
import { validateStaffProfileFields } from "@/lib/auth/validation";
import type { FlashMessage } from "@/store";
import type { AuthenticatedProfile } from "@/types/campuscare";
import type { StaffView } from "./StaffOverviewView";

export function StaffProfileView({
  activeStaff,
  initial,
  isAdminPreview = false,
  onUpdateProfile,
  onUpdatePassword,
  onFlash,
  onNavigate,
}: {
  activeStaff: AuthenticatedProfile;
  initial: string;
  isAdminPreview?: boolean;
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
                const check = validateStaffProfileFields({
                  fullName: sName,
                  staffTitle: sTitle,
                  department: sDept,
                });
                if (!check.ok) {
                  onFlash({ type: "danger", text: check.error });
                  return;
                }
                setSavingProfile(true);
                await onUpdateProfile({
                  userName: check.values.fullName,
                  staffTitle: check.values.staffTitle,
                  department: check.values.department,
                });
                setSavingProfile(false);
              }}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="staff-full-name">
                  Full Name <span className="required-star">*</span>
                </label>
                <input
                  id="staff-full-name"
                  className="form-control"
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  disabled={isAdminPreview}
                  required
                />
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="staff-role-title">
                    Role Title <span className="required-star">*</span>
                  </label>
                  <input
                    id="staff-role-title"
                    className="form-control"
                    value={sTitle}
                    onChange={(e) => setSTitle(e.target.value)}
                    placeholder="e.g. Facilities Maintenance"
                    disabled={isAdminPreview}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="staff-department">
                    Department <span className="required-star">*</span>
                  </label>
                  <input
                    id="staff-department"
                    className="form-control"
                    value={sDept}
                    onChange={(e) => setSDept(e.target.value)}
                    placeholder="e.g. Facilities"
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
                  {savingProfile ? "Saving..." : "Save Staff Profile"}
                </button>
              )}
            </form>
          </div>

          {!isAdminPreview && (
            <ChangePasswordCard
              idPrefix="staff"
              onUpdatePassword={onUpdatePassword}
              onFlash={onFlash}
            />
          )}
        </div>
      </div>
    </div>
  );
}
