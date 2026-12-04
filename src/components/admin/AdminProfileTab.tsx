"use client";

import React, { useEffect, useState } from "react";
import { ChangePasswordCard } from "@/components/ui/ChangePasswordCard";
import type { FlashMessage } from "@/store";
import type { AuthenticatedProfile, ProfileRecord } from "@/types/campuscare";

export function AdminProfileTab({
  currentUser,
  allProfiles,
  onUpdateProfile,
  onUpdatePassword,
  onFlash,
}: {
  currentUser: AuthenticatedProfile;
  allProfiles: ProfileRecord[];
  onUpdateProfile: (payload: { userName: string }) => Promise<boolean>;
  onUpdatePassword: (newPassword: string) => Promise<boolean>;
  onFlash: (flash: FlashMessage) => void;
}) {
  const [adminName, setAdminName] = useState(currentUser.userName);
  const [savingAdminProfile, setSavingAdminProfile] = useState(false);

  useEffect(() => {
    setAdminName(currentUser.userName);
  }, [currentUser.userName]);

  return (
    <div className="admin-two-col equal">
      <div style={{ display: "grid", gap: "20px" }}>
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
              await onUpdateProfile({ userName: adminName });
              setSavingAdminProfile(false);
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="admin-email">
                Email
              </label>
              <input
                id="admin-email"
                className="form-control"
                value={currentUser.userEmail}
                disabled
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-full-name">
                Full Name
              </label>
              <input
                id="admin-full-name"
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
        </section>

        <ChangePasswordCard
          idPrefix="admin"
          variant="admin"
          onUpdatePassword={onUpdatePassword}
          onFlash={onFlash}
        />
      </div>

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
  );
}
