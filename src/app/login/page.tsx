"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCampusCare } from "@/store";
import { getPortalPathForRole } from "@/lib/auth/roles";
import {
  validateEmailAddress,
  validateStrongPassword,
  validateStudentProfileFields,
} from "@/lib/auth/validation";
import { PasswordRequirements } from "@/components/PasswordRequirements";

const QUERY_ERROR_MESSAGES: Record<string, string> = {
  supabase_not_configured:
    "Supabase environment variables are not configured. Please check your setup.",
  profile_missing:
    "Your account profile was not found in the database. Please sign out and contact CampusCare support.",
  role_invalid:
    "Your account does not have a valid CampusCare role assigned. Please contact support.",
  oauth_cancelled:
    "Google sign-in was cancelled. You can try again or sign in with your campus email.",
  oauth_failed:
    "Unable to complete Google sign-in. Please verify Google OAuth is enabled and try again.",
  account_deactivated:
    "This account has been deactivated. Please contact a CampusCare administrator.",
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
  const {
    isReady,
    currentUser,
    login,
    loginWithGoogle,
    register,
    logout,
    flash,
    clearFlash,
  } = useCampusCare();

  const [mode, setMode] = useState<"signin" | "register">("signin");

  // Sign-In state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Register state
  const [regName, setRegName] = useState("");
  const [regNim, setRegNim] = useState("");
  const [regFaculty, setRegFaculty] = useState("");
  const [regProgram, setRegProgram] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [error, setError] = useState("");
  const [queryErrorCode, setQueryErrorCode] = useState<string | null>(null);
  const [confirmationNotice, setConfirmationNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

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

    const profileCheck = validateStudentProfileFields({
      fullName: regName,
      studentNim: regNim,
      faculty: regFaculty,
      studyProgram: regProgram,
    });
    if (!profileCheck.ok) {
      setError(profileCheck.error);
      return;
    }

    const emailCheck = validateEmailAddress(regEmail);
    if (!emailCheck.ok) {
      setError(emailCheck.error);
      return;
    }

    const passwordCheck = validateStrongPassword(regPassword);
    if (!passwordCheck.ok) {
      setError(passwordCheck.error);
      return;
    }

    setSubmitting(true);
    const res = await register({
      userName: profileCheck.values.fullName,
      studentNim: profileCheck.values.studentNim,
      faculty: profileCheck.values.faculty,
      studyProgram: profileCheck.values.studyProgram,
      userEmail: emailCheck.value,
      userPassword: regPassword,
    });
    setSubmitting(false);

    if (res.ok) {
      if (res.requiresEmailConfirmation) {
        clearFlash();
        setConfirmationNotice(
          res.message ??
            `Confirmation email sent to ${emailCheck.value}. Please verify your email address before signing in.`
        );
        setEmail(emailCheck.value);
        setPassword("");
        setShowPassword(false);
        setRegName("");
        setRegNim("");
        setRegFaculty("");
        setRegProgram("");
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

  const handleGoogleAuth = async () => {
    if (submitting || googleLoading) return;
    setError("");
    setConfirmationNotice("");
    setGoogleLoading(true);
    const res = await loginWithGoogle();
    if (!res.ok) {
      setGoogleLoading(false);
      setError(res.error ?? "Unable to sign in with Google.");
    }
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

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={submitting || googleLoading}
          className="btn-google"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>
            {googleLoading ? "Connecting to Google..." : "Continue with Google"}
          </span>
        </button>

        <div className="auth-divider" role="separator" aria-label="or">
          <span>OR</span>
        </div>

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
              disabled={submitting || googleLoading}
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
                Full Name <span className="required-star">*</span>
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
                Student ID Number (NIM) <span className="required-star">*</span>
              </label>
              <input
                type="text"
                id="reg_nim"
                className="form-control"
                placeholder="e.g. 2201010199"
                value={regNim}
                onChange={(e) => setRegNim(e.target.value)}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg_faculty">
                  Faculty <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  id="reg_faculty"
                  className="form-control"
                  placeholder="e.g. Information Technology & Science"
                  value={regFaculty}
                  onChange={(e) => setRegFaculty(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg_program">
                  Study Program <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  id="reg_program"
                  className="form-control"
                  placeholder="e.g. Information Systems"
                  value={regProgram}
                  onChange={(e) => setRegProgram(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg_email">
                Campus Email <span className="required-star">*</span>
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
                Password <span className="required-star">*</span>
              </label>
              <PasswordField
                id="reg_password"
                value={regPassword}
                onChange={setRegPassword}
                placeholder="Min 8 chars, upper, lower, number & symbol"
                visible={showRegPassword}
                onToggleVisibility={() => setShowRegPassword((prev) => !prev)}
              />
              <PasswordRequirements password={regPassword} />
            </div>

            <div
              style={{
                fontSize: "12px",
                color: "var(--color-slate)",
                marginBottom: "12px",
                lineHeight: 1.5,
              }}
            >
              Public registration creates a Student account only. Staff accounts
              are provisioned by a CampusCare Administrator.
            </div>

            <button
              type="submit"
              disabled={submitting || googleLoading}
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
