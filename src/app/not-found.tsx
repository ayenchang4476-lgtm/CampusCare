import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ textAlign: "center" }}>
        <span className="eyebrow-label" style={{ marginBottom: "8px" }}>
          404 — Not Found
        </span>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "30px",
            color: "var(--color-obsidian)",
            marginBottom: "10px",
          }}
        >
          Page Not Found
        </h1>
        <p
          style={{
            fontSize: "14px",
            color: "var(--color-slate)",
            marginBottom: "24px",
          }}
        >
          The CampusCare page you requested does not exist or has moved.
        </p>
        <Link href="/login" className="btn btn-primary btn-sm">
          Return to CampusCare
        </Link>
      </div>
    </div>
  );
}
