"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCampusCare } from "@/store";
import { getPortalPathForRole } from "@/lib/auth/roles";

const QUERY_ERROR_MESSAGES: Record<string, string> = {
  supabase_not_configured:
    "Supabase environment variables are not configured. Please check your setup.",
  profile_missing:
    "Your account profile was not found in the database. Please sign out and contact CampusCare support.",
  role_invalid:
    "Your account does not have a valid CampusCare role assigned. Please contact support.",
};

function PasswordField({
  id,
  value,
  onChange,
  placeholder,
  visible,
  onToggleVisibility,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  visible: boolean;
  onToggleVisibility: () => void;
}) {
  return (
    <div style={{ position: "relative" }}>
      <input
        type={visible ? "text" : "password"}
        id={id}
        className="form-control"
        style={{ paddingRight: "46px" }}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
      <button
        type="button"
        onClick={onToggleVisibility}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        style={{
          position: "absolute",
          right: "12px",
          top: "50%",
          transform: "translateY(-50%)",
          background: "transparent",
          border: "none",
          padding: "4px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--color-slate)",
          cursor: "pointer",
        }}
      >
        {visible ? (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <path d="m1 1 22 22" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
          </svg>
        ) : (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default function AuthPage() {
  const router = useRouter();
  const { isReady, currentUser, login, register, logout, flash, clearFlash } =
    useCampusCare();

  const [mode, setMode] = useState<"signin" | "register">("signin");

  // Sign-In state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Register state
  const [regName, setRegName] = useState("");
  const [regNim, setRegNim] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [error, setError] = useState("");
  const [queryErrorCode, setQueryErrorCode] = useState<string | null>(null);
  const [confirmationNotice, setConfirmationNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const err = params.get("error");
    if (err) {
      setQueryErrorCode(err);
      setError(
        QUERY_ERROR_MESSAGES[err] ?? "Authentication failed. Please sign in."
      );
    }
  }, []);

  useEffect(() => {
    if (isReady && currentUser) {
      router.replace(getPortalPathForRole(currentUser.roleName));
    }
  }, [isReady, currentUser, router]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setConfirmationNotice("");
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);

    if (res.ok) {
      const target =
        res.redirectPath ?? getPortalPathForRole(res.roleName ?? "student");
      router.replace(target);
      router.refresh();
    } else {
      setError(res.error ?? "Sign in failed.");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setConfirmationNotice("");

    if (!regName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (regPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    const res = await register({
      userName: regName,
      studentNim: regNim,
      userEmail: regEmail,
      userPassword: regPassword,
    });
    setSubmitting(false);

    if (res.ok) {
      if (res.requiresEmailConfirmation) {
        clearFlash();
        setConfirmationNotice(
          res.message ??
            `Confirmation email sent to ${regEmail.trim()}. Please verify your email address before signing in.`
        );
        setEmail(regEmail.trim().toLowerCase());
        setPassword("");
        setShowPassword(false);
        setRegName("");
        setRegNim("");
        setRegEmail("");
        setRegPassword("");
        setShowRegPassword(false);
        setMode("signin");
      } else {
        router.replace(res.redirectPath ?? "/student");
        router.refresh();
      }
    } else {
      setError(res.error ?? "Registration failed.");
    }
  };

  const handleClearBrokenSession = async () => {
    await logout();
    setQueryErrorCode(null);
    setError("");
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <div
            style={{
              width: "58px",
              height: "58px",
              margin: "0 auto 14px",
              background:
                "linear-gradient(135deg, var(--color-midnight), var(--color-obsidian))",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              boxShadow: "0 8px 20px rgba(6, 8, 23, 0.25)",
            }}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </div>
          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "28px",
              color: "var(--color-obsidian)",
              marginBottom: "6px",
            }}
          >
            CampusCare
          </h1>
          <p style={{ fontSize: "14px", color: "var(--color-slate)" }}>
            {mode === "signin"
              ? "Sign in to your CampusCare Portal"
              : "Create a New Student Account"}
          </p>
        </div>

        {/* Mode Tabs */}
        <div
          className="filter-tabs"
          style={{
            justifyContent: "center",
            marginBottom: "22px",
            background: "rgba(22,37,79,0.04)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError("");
              setShowRegPassword(false);
            }}
            className={`filter-btn ${mode === "signin" ? "active" : ""}`}
            style={{ flex: 1 }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
              setConfirmationNotice("");
              setShowPassword(false);
            }}
            className={`filter-btn ${mode === "register" ? "active" : ""}`}
            style={{ flex: 1 }}
          >
            Register
          </button>
        </div>

        {flash && (
          <div
            className={`alert alert-${flash.type}`}
            style={{ marginBottom: "20px" }}
          >
            <span>{flash.text}</span>
            <button
              type="button"
              onClick={clearFlash}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              ✕
            </button>
          </div>
        )}

        {confirmationNotice && (
          <div className="alert alert-info" style={{ marginBottom: "20px" }}>
            <span>{confirmationNotice}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: "20px" }}>
            <div style={{ display: "grid", gap: "8px", width: "100%" }}>
              <span>{error}</span>
              {(queryErrorCode === "profile_missing" ||
                queryErrorCode === "role_invalid") && (
                <button
                  type="button"
                  onClick={handleClearBrokenSession}
                  className="btn btn-secondary btn-sm"
                  style={{ justifySelf: "start" }}
                >
                  Sign out and try another account
                </button>
              )}
            </div>
          </div>
        )}

        {mode === "signin" ? (
          <form onSubmit={handleSignIn}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Campus Email
              </label>
              <input
                type="email"
                id="email"
                className="form-control"
                placeholder="name@campuscare.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <PasswordField
                id="password"
                value={password}
                onChange={setPassword}
                placeholder="••••••••"
                visible={showPassword}
                onToggleVisibility={() => setShowPassword((prev) => !prev)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-pill-arrow btn-primary"
              style={{ width: "100%", marginTop: "6px", paddingLeft: "28px" }}
            >
              <span>{submitting ? "Signing In..." : "Sign In Now"}</span>
              <span className="arrow-circle">→</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg_name">
                Full Name
              </label>
              <input
                type="text"
                id="reg_name"
                className="form-control"
                placeholder="e.g. Sheril Gissel Karundeng"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg_nim">
                Student ID Number (NIM){" "}
                <span
                  style={{
                    fontWeight: 400,
                    color: "var(--color-slate)",
                    fontSize: "12px",
                  }}
                >
                  (Optional)
                </span>
              </label>
              <input
                type="text"
                id="reg_nim"
                className="form-control"
                placeholder="e.g. 2201010199"
                value={regNim}
                onChange={(e) => setRegNim(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg_email">
                Campus Email
              </label>
              <input
                type="email"
                id="reg_email"
                className="form-control"
                placeholder="name@campuscare.ac.id"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg_password">
                Password
              </label>
              <PasswordField
                id="reg_password"
                value={regPassword}
                onChange={setRegPassword}
                placeholder="Minimum 6 characters"
                visible={showRegPassword}
                onToggleVisibility={() => setShowRegPassword((prev) => !prev)}
              />
            </div>

            <div
              style={{
                fontSize: "12px",
                color: "var(--color-slate)",
                marginBottom: "12px",
                lineHeight: 1.5,
              }}
            >
              Student registration creates a Student account. After registering,
              please confirm your email address before signing in.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-pill-arrow btn-primary"
              style={{ width: "100%", marginTop: "6px", paddingLeft: "28px" }}
            >
              <span>
                {submitting ? "Creating Account..." : "Register Account"}
              </span>
              <span className="arrow-circle">→</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
