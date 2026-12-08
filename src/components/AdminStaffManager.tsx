"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Complaint, StaffAccountOption } from "@/types/campuscare";
import {
  validateEmailAddress,
  validateStaffProfileFields,
  validateStrongPassword,
} from "@/lib/auth/validation";
import { PasswordRequirements } from "@/components/PasswordRequirements";
import { CollapsibleSection } from "@/components/CollapsibleSection";

export interface ManagedStaffRecord {
  id: string;
  fullName: string;
  email: string;
  staffTitle: string | null;
  department: string | null;
  roleId: number;
  createdAt: string;
  isActive: boolean;
  bannedUntil: string | null;
  lastSignInAt: string | null;
}

function secureRandomIndex(max: number): number {
  if (
    typeof window !== "undefined" &&
    window.crypto &&
    typeof window.crypto.getRandomValues === "function"
  ) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    let rand = 0;
    do {
      window.crypto.getRandomValues(arr);
      rand = arr[0];
    } while (rand >= limit);
    return rand % max;
  }
  return Math.floor(Math.random() * max);
}

function generateStrongTemporaryPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*?";
  const all = upper + lower + digits + symbols;

  const pick = (chars: string) => chars[secureRandomIndex(chars.length)];

  const raw = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    pick(all),
    pick(all),
    pick(all),
    pick(all),
  ];

  for (let i = raw.length - 1; i > 0; i -= 1) {
    const j = secureRandomIndex(i + 1);
    const tmp = raw[i];
    raw[i] = raw[j];
    raw[j] = tmp;
  }

  return raw.join("");
}

interface AdminStaffManagerProps {
  staffAccounts: StaffAccountOption[];
  allComplaints: Complaint[];
  onViewAssignedComplaints: (staffId: string) => void;
  onRefreshStore: () => Promise<void>;
  onStaffStatusChange?: (staff: ManagedStaffRecord[]) => void;
  onFlash: (flash: {
    type: "success" | "danger" | "info";
    text: string;
  }) => void;
}

export function AdminStaffManager({
  staffAccounts,
  allComplaints,
  onViewAssignedComplaints,
  onRefreshStore,
  onStaffStatusChange,
  onFlash,
}: AdminStaffManagerProps) {
  const [managedStaff, setManagedStaff] = useState<ManagedStaffRecord[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [adminApiConfigured, setAdminApiConfigured] = useState(true);
  const [loadNotice, setLoadNotice] = useState("");

  // Create form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [staffTitle, setStaffTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<{
    email: string;
    password: string;
    fullName: string;
  } | null>(null);

  // Edit modal state
  const [editingStaff, setEditingStaff] = useState<ManagedStaffRecord | null>(
    null
  );
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editDept, setEditDept] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const onStaffStatusChangeRef = useRef(onStaffStatusChange);
  onStaffStatusChangeRef.current = onStaffStatusChange;

  const loadManagedStaff = useCallback(async () => {
    setLoadingStaff(true);
    setLoadNotice("");
    try {
      const res = await fetch("/api/admin/staff", { cache: "no-store" });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        adminApiConfigured?: boolean;
        staff?: ManagedStaffRecord[];
        error?: string;
      };

      if (res.status === 503 && json.adminApiConfigured === false) {
        setAdminApiConfigured(false);
        setLoadNotice(
          json.error ||
            "Staff provisioning requires SUPABASE_SERVICE_ROLE_KEY on the server."
        );
        setManagedStaff([]);
        return;
      }

      if (!res.ok || !json.ok) {
        setLoadNotice(json.error || "Unable to load managed staff directory.");
        return;
      }

      const nextStaff = json.staff ?? [];
      setAdminApiConfigured(true);
      setManagedStaff(nextStaff);
      onStaffStatusChangeRef.current?.(nextStaff);
    } catch {
      setLoadNotice("Unable to reach the Staff management service.");
    } finally {
      setLoadingStaff(false);
    }
  }, []);

  useEffect(() => {
    void loadManagedStaff();
  }, [loadManagedStaff]);

  useEffect(() => {
    if (!editingStaff) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !savingEdit) {
        setEditingStaff(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingStaff, savingEdit]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreateError("");
    setCreatedCredentials(null);

    const profileCheck = validateStaffProfileFields({
      fullName,
      staffTitle,
      department,
    });
    if (!profileCheck.ok) {
      setCreateError(profileCheck.error);
      return;
    }

    const emailCheck = validateEmailAddress(email);
    if (!emailCheck.ok) {
      setCreateError(emailCheck.error);
      return;
    }

    const pwCheck = validateStrongPassword(password);
    if (!pwCheck.ok) {
      setCreateError(pwCheck.error);
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profileCheck.values.fullName,
          email: emailCheck.value,
          staffTitle: profileCheck.values.staffTitle,
          department: profileCheck.values.department,
          password,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        staff?: ManagedStaffRecord;
      };

      if (!res.ok || !json.ok) {
        setCreateError(json.error || "Unable to create Staff account.");
        return;
      }

      setCreatedCredentials({
        fullName: profileCheck.values.fullName,
        email: emailCheck.value,
        password,
      });
      setFullName("");
      setEmail("");
      setStaffTitle("");
      setDepartment("");
      setPassword("");
      setShowPassword(false);

      onFlash({
        type: "success",
        text: `Staff account created for ${profileCheck.values.fullName} (${emailCheck.value}).`,
      });

      await Promise.all([loadManagedStaff(), onRefreshStore()]);
    } catch {
      setCreateError("Network error while creating Staff account.");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (staff: ManagedStaffRecord) => {
    setEditingStaff(staff);
    setEditName(staff.fullName);
    setEditEmail(staff.email);
    setEditTitle(staff.staffTitle ?? "");
    setEditDept(staff.department ?? "");
    setEditError("");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || savingEdit) return;
    setEditError("");

    const profileCheck = validateStaffProfileFields({
      fullName: editName,
      staffTitle: editTitle,
      department: editDept,
    });
    if (!profileCheck.ok) {
      setEditError(profileCheck.error);
      return;
    }

    const emailCheck = validateEmailAddress(editEmail);
    if (!emailCheck.ok) {
      setEditError(emailCheck.error);
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(
        `/api/admin/staff/${encodeURIComponent(editingStaff.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update",
            fullName: profileCheck.values.fullName,
            email: emailCheck.value,
            staffTitle: profileCheck.values.staffTitle,
            department: profileCheck.values.department,
          }),
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setEditError(json.error || "Unable to update Staff account.");
        return;
      }

      onFlash({
        type: "success",
        text: `Updated Staff profile for ${profileCheck.values.fullName}.`,
      });
      setEditingStaff(null);
      await Promise.all([loadManagedStaff(), onRefreshStore()]);
    } catch {
      setEditError("Network error while updating Staff account.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (staff: ManagedStaffRecord) => {
    if (togglingId) return;
    const action = staff.isActive ? "deactivate" : "reactivate";
    const confirmed = window.confirm(
      staff.isActive
        ? `Deactivate ${staff.fullName} (${staff.email})? They will no longer be able to sign in, while their historical complaint records remain intact.`
        : `Reactivate ${staff.fullName} (${staff.email}) so they can sign in again?`
    );
    if (!confirmed) return;

    setTogglingId(staff.id);
    try {
      const res = await fetch(
        `/api/admin/staff/${encodeURIComponent(staff.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onFlash({
          type: "danger",
          text: json.error || `Unable to ${action} Staff account.`,
        });
        return;
      }

      onFlash({
        type: "info",
        text:
          action === "deactivate"
            ? `${staff.fullName} has been deactivated.`
            : `${staff.fullName} has been reactivated.`,
      });
      await Promise.all([loadManagedStaff(), onRefreshStore()]);
    } catch {
      onFlash({
        type: "danger",
        text: `Network error while trying to ${action} Staff account.`,
      });
    } finally {
      setTogglingId(null);
    }
  };

  // Merge managed staff (with email/active state) with store fallback if Admin API isn't configured yet.
  const displayStaff: ManagedStaffRecord[] =
    managedStaff.length > 0
      ? managedStaff
      : staffAccounts.map((s) => ({
          id: s.id,
          fullName: s.fullName,
          email: "",
          staffTitle: s.staffTitle,
          department: s.department,
          roleId: 2,
          createdAt: "",
          isActive: true,
          bannedUntil: null,
          lastSignInAt: null,
        }));

  return (
    <div style={{ display: "grid", gap: "24px" }}>
      {loadNotice && (
        <div
          className={`alert ${adminApiConfigured ? "alert-danger" : "alert-info"}`}
          style={{ marginBottom: 0 }}
        >
          <span>
            <strong>
              {adminApiConfigured
                ? "Staff service notice:"
                : "Server configuration required:"}
            </strong>{" "}
            {loadNotice}
          </span>
        </div>
      )}

      {/* CREATE STAFF ACCOUNT (Collapsible) */}
      <CollapsibleSection
        title="Create Staff Account"
        subtitle="Provision a new Staff authentication account and automatically assign the verified Staff role."
        defaultOpen={false}
        badge={
          <span
            className={`status-badge ${
              adminApiConfigured ? "badge-resolved" : "badge-pending"
            }`}
          >
            <span className="status-dot" />
            {adminApiConfigured ? "Server Admin API Ready" : "Requires Server Key"}
          </span>
        }
      >
        <div style={{ padding: "24px" }}>
          {createdCredentials && (
            <div className="alert alert-success" style={{ marginBottom: "20px" }}>
              <div style={{ display: "grid", gap: "4px" }}>
                <strong>
                  Staff account created for {createdCredentials.fullName}
                </strong>
                <span>
                  Share these initial credentials securely with the staff member
                  (they should change their password after first login):
                </span>
                <span style={{ fontFamily: "monospace", fontSize: "13px" }}>
                  Email: {createdCredentials.email} | Temporary Password:{" "}
                  {createdCredentials.password}
                </span>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setCreatedCredentials(null)}
              >
                ✕
              </button>
            </div>
          )}

          {createError && (
            <div className="alert alert-danger" style={{ marginBottom: "18px" }}>
              <span>{createError}</span>
            </div>
          )}

          <form onSubmit={handleCreateStaff}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="staff-create-name">
                  Full Name <span className="required-star">*</span>
                </label>
                <input
                  id="staff-create-name"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Michael Tan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={!adminApiConfigured || creating}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="staff-create-email">
                  Campus Email <span className="required-star">*</span>
                </label>
                <input
                  id="staff-create-email"
                  type="email"
                  className="form-control"
                  placeholder="staff.member@campuscare.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!adminApiConfigured || creating}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="staff-create-title">
                  Staff Title <span className="required-star">*</span>
                </label>
                <input
                  id="staff-create-title"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Facilities Technician"
                  value={staffTitle}
                  onChange={(e) => setStaffTitle(e.target.value)}
                  disabled={!adminApiConfigured || creating}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="staff-create-dept">
                  Department <span className="required-star">*</span>
                </label>
                <input
                  id="staff-create-dept"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Facilities & Infrastructure"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  disabled={!adminApiConfigured || creating}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                  marginBottom: "8px",
                }}
              >
                <label
                  className="form-label"
                  htmlFor="staff-create-password"
                  style={{ marginBottom: 0 }}
                >
                  Temporary Password <span className="required-star">*</span>
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={!adminApiConfigured || creating}
                    onClick={() => {
                      setPassword(generateStrongTemporaryPassword());
                      setShowPassword(true);
                    }}
                  >
                    Generate Strong Password
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={!adminApiConfigured || creating}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <input
                id="staff-create-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                className="form-control"
                placeholder="Min 8 chars, upper, lower, number & symbol"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={!adminApiConfigured || creating}
                required
              />
              <PasswordRequirements password={password} />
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
              <span style={{ fontSize: "12.5px", color: "#7A8499" }}>
                Role is automatically assigned from the database{" "}
                <code>roles</code> table (<code>staff</code>). Account is
                activated immediately without relying on SMTP invites.
              </span>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!adminApiConfigured || creating}
              >
                {creating ? "Creating Staff Account..." : "+ Create Staff Account"}
              </button>
            </div>
          </form>
        </div>
      </CollapsibleSection>

      {/* STAFF DIRECTORY */}
      <CollapsibleSection
        title={`Staff Accounts (${displayStaff.length})`}
        subtitle="Manage staff details, monitor workload, or deactivate accounts without deleting complaint history."
        defaultOpen={true}
        headerActions={
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void loadManagedStaff()}
            disabled={loadingStaff}
          >
            {loadingStaff ? "Refreshing..." : "Refresh List"}
          </button>
        }
      >
        <div style={{ padding: "24px" }}>
          {displayStaff.length === 0 ? (
            <div style={{ padding: "24px", textAlign: "center", color: "#7A8499" }}>
              {loadingStaff
                ? "Loading Staff accounts..."
                : "No Staff profiles found yet. Use Create Staff Account above to provision one."}
            </div>
          ) : (
            <div className="admin-staff-grid">
              {displayStaff.map((person) => {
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
                  <article
                    key={person.id}
                    className="admin-staff-card"
                    style={
                      !person.isActive
                        ? {
                            opacity: 0.78,
                            borderColor: "#fecaca",
                            background: "#fffafa",
                          }
                        : undefined
                    }
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        marginBottom: "16px",
                        paddingBottom: "16px",
                        borderBottom: "1px solid #E3E8EF",
                      }}
                    >
                      <div className="admin-avatar">{initials || "ST"}</div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "8px",
                            flexWrap: "wrap",
                          }}
                        >
                          <h3
                            style={{
                              fontFamily: "var(--font-serif)",
                              fontSize: "17px",
                              color: "#060817",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {person.fullName}
                          </h3>
                          <span
                            className={`status-badge ${
                              person.isActive ? "badge-resolved" : "badge-rejected"
                            }`}
                            style={{ padding: "3px 10px", fontSize: "11px" }}
                          >
                            <span className="status-dot" />
                            {person.isActive ? "Active" : "Deactivated"}
                          </span>
                        </div>
                        <p style={{ fontSize: "12.5px", color: "#7A8499" }}>
                          {person.staffTitle ?? "Staff Member"}
                        </p>
                        {person.email && (
                          <p
                            style={{
                              fontSize: "12px",
                              color: "#667D9D",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={person.email}
                          >
                            {person.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "13px",
                        marginBottom: "8px",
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
                        marginBottom: "8px",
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
                        marginBottom: "16px",
                      }}
                    >
                      <span style={{ color: "#7A8499" }}>Resolved</span>
                      <strong style={{ color: "#16a34a" }}>
                        {resolvedWorkload}
                      </strong>
                    </div>

                    <div style={{ display: "grid", gap: "8px" }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ width: "100%" }}
                        onClick={() => onViewAssignedComplaints(person.id)}
                      >
                        View assigned complaints →
                      </button>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                        }}
                      >
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={!adminApiConfigured}
                          onClick={() => openEditModal(person)}
                        >
                          Edit Info
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            person.isActive ? "btn-danger" : "btn-primary"
                          }`}
                          disabled={
                            !adminApiConfigured || togglingId === person.id
                          }
                          onClick={() => void handleToggleStatus(person)}
                        >
                          {togglingId === person.id
                            ? "Saving..."
                            : person.isActive
                            ? "Deactivate"
                            : "Reactivate"}
                        </button>
                      </div>

                      <Link
                        href={`/staff?as=${encodeURIComponent(person.id)}`}
                        className="btn btn-secondary btn-sm"
                        style={{ width: "100%", textAlign: "center" }}
                      >
                        Preview Staff Portal ↗
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </CollapsibleSection>

      {/* EDIT STAFF MODAL */}
      {editingStaff && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-staff-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingEdit) {
              setEditingStaff(null);
            }
          }}
        >
          <div className="admin-modal">
            <form onSubmit={handleSaveEdit}>
              <div className="admin-modal-header">
                <div style={{ minWidth: 0 }}>
                  <span className="admin-eyebrow">Staff Account</span>
                  <h2
                    id="edit-staff-modal-title"
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "21px",
                      color: "#060817",
                    }}
                  >
                    Edit Staff Information
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  className="btn btn-secondary btn-sm"
                  style={{ padding: "6px 12px" }}
                  onClick={() => setEditingStaff(null)}
                  disabled={savingEdit}
                >
                  ✕
                </button>
              </div>

              <div className="admin-modal-body">
                {editError && (
                  <div className="alert alert-danger" style={{ marginBottom: "16px" }}>
                    <span>{editError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-staff-name">
                    Full Name <span className="required-star">*</span>
                  </label>
                  <input
                    id="edit-staff-name"
                    type="text"
                    className="form-control"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-staff-email">
                    Email <span className="required-star">*</span>
                  </label>
                  <input
                    id="edit-staff-email"
                    type="email"
                    className="form-control"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-staff-title">
                      Staff Title <span className="required-star">*</span>
                    </label>
                    <input
                      id="edit-staff-title"
                      type="text"
                      className="form-control"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-staff-dept">
                      Department <span className="required-star">*</span>
                    </label>
                    <input
                      id="edit-staff-dept"
                      type="text"
                      className="form-control"
                      value={editDept}
                      onChange={(e) => setEditDept(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div
                className="admin-modal-footer"
                style={{ justifyContent: "flex-end" }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditingStaff(null)}
                  disabled={savingEdit}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={savingEdit}
                >
                  {savingEdit ? "Saving..." : "Save Staff Info"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
