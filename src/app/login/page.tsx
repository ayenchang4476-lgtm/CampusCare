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

export default function AuthPage() {
  const router = useRouter();
  const { isReady, currentUser, login, register, logout, flash, clearFlash } =
    useCampusCare();

  const [mode, setMode] = useState<"signin" | "register">("signin");

  // Sign-In state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Register state
  const [regName, setRegName] = useState("");
  const [regNim, setRegNim] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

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
        setRegName("");
        setRegNim("");
        setRegEmail("");
        setRegPassword("");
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
              <input
                type="password"
                id="password"
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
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
              <input
                type="password"
                id="reg_password"
                className="form-control"
                placeholder="Minimum 6 characters"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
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
