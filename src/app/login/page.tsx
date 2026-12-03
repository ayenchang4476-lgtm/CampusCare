"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useCampusCare } from "@/store";

export default function AuthPage() {
  const router = useRouter();
  const { login, loginQuickRole, register, flash, clearFlash } =
    useCampusCare();

  const [mode, setMode] = useState<"signin" | "register">("signin");

  // Sign-In state
  const [email, setEmail] = useState("student@campuscare.ac.id");
  const [password, setPassword] = useState("student123");

  // Register state
  const [regName, setRegName] = useState("");
  const [regNim, setRegNim] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigateByRole = (roleID?: number) => {
    if (roleID === 2) router.push("/staff");
    else if (roleID === 3) router.push("/admin");
    else router.push("/student");
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);

    if (res.ok) {
      navigateByRole(res.roleID);
    } else {
      setError(res.error ?? "Sign in failed.");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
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
      setEmail(regEmail);
      setPassword(regPassword);
      setRegName("");
      setRegNim("");
      setRegEmail("");
      setRegPassword("");
      setMode("signin");
    } else {
      setError(res.error ?? "Registration failed.");
    }
  };

  const handleQuickRole = async (roleID: 1 | 2 | 3) => {
    setError("");
    await loginQuickRole(roleID);
    navigateByRole(roleID);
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

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: "20px" }}>
            <span>{error}</span>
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

            <div
              style={{
                marginTop: "20px",
                padding: "16px",
                borderRadius: "var(--radius-sm)",
                background: "rgba(22, 37, 79, 0.04)",
                border: "1px dashed rgba(102, 125, 157, 0.35)",
                fontSize: "12.5px",
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: "10px" }}>
                💡 1-Click Portal Demo Access:
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "8px",
                  marginBottom: "10px",
                }}
              >
                <button
                  type="button"
                  onClick={() => handleQuickRole(1)}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: "6px 8px", fontSize: "11.5px" }}
                >
                  Student Portal
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRole(2)}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: "6px 8px", fontSize: "11.5px" }}
                >
                  Staff Portal
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRole(3)}
                  className="btn btn-primary btn-sm"
                  style={{ padding: "6px 8px", fontSize: "11.5px" }}
                >
                  Admin Portal
                </button>
              </div>
              <div style={{ color: "var(--color-slate)" }}>
                Student: <code>student@campuscare.ac.id</code> /{" "}
                <code>student123</code>
              </div>
              <div style={{ color: "var(--color-slate)" }}>
                Staff: <code>staff@campuscare.ac.id</code> /{" "}
                <code>staff123</code> · Admin:{" "}
                <code>admin@campuscare.ac.id</code> / <code>admin123</code>
              </div>
            </div>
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
                Student ID Number (NIM)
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
