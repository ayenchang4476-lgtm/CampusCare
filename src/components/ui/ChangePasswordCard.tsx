"use client";

import React, { useState } from "react";
import type { FlashMessage } from "@/store";
import { validateStrongPassword } from "@/lib/auth/validation";
import { PasswordRequirements } from "@/components/PasswordRequirements";

export function ChangePasswordCard({
  onUpdatePassword,
  onFlash,
  idPrefix,
  variant = "modern",
}: {
  onUpdatePassword: (newPassword: string) => Promise<boolean>;
  onFlash: (flash: FlashMessage) => void;
  idPrefix: string;
  variant?: "modern" | "admin";
}) {
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const pwCheck = validateStrongPassword(newPass);
    if (!pwCheck.ok) {
      onFlash({
        type: "danger",
        text: pwCheck.error,
      });
      return;
    }
    if (newPass !== confirmPass) {
      onFlash({ type: "danger", text: "Password confirmation does not match." });
      return;
    }
    setSaving(true);
    const ok = await onUpdatePassword(newPass);
    setSaving(false);
    if (ok) {
      setNewPass("");
      setConfirmPass("");
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit}>
      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label" htmlFor={`${idPrefix}-new-pass`}>
            New Password <span className="required-star">*</span>
          </label>
          <input
            id={`${idPrefix}-new-pass`}
            type="password"
            className="form-control"
            placeholder="Min 8 chars, upper, lower, number & symbol"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            minLength={8}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor={`${idPrefix}-confirm-pass`}>
            Confirm Password <span className="required-star">*</span>
          </label>
          <input
            id={`${idPrefix}-confirm-pass`}
            type="password"
            className="form-control"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            minLength={8}
            required
          />
        </div>
      </div>
      <div style={{ marginBottom: "16px" }}>
        <PasswordRequirements password={newPass} />
      </div>
      <button
        type="submit"
        disabled={saving}
        className={
          variant === "admin" ? "btn btn-secondary btn-sm" : "btn btn-outline"
        }
      >
        {saving ? "Updating..." : "Update Password"}
      </button>
    </form>
  );

  if (variant === "admin") {
    return (
      <section className="admin-panel" style={{ padding: "24px" }}>
        <h2
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "20px",
            color: "#060817",
            marginBottom: "14px",
          }}
        >
          Change Password
        </h2>
        {formContent}
      </section>
    );
  }

  return (
    <div className="modern-card">
      <h3
        style={{
          fontFamily: "var(--font-serif)",
          fontSize: "20px",
          marginBottom: "18px",
        }}
      >
        Change Password
      </h3>
      {formContent}
    </div>
  );
}
