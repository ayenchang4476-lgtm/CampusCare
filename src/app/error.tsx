"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ textAlign: "center" }}>
        <span className="eyebrow-label" style={{ marginBottom: "8px" }}>
          Unexpected Error
        </span>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "28px",
            color: "var(--color-obsidian)",
            marginBottom: "10px",
          }}
        >
          Something went wrong
        </h1>
        <p
          style={{
            fontSize: "14px",
            color: "var(--color-slate)",
            marginBottom: "24px",
          }}
        >
          {error.message ||
            "An unexpected error occurred while loading CampusCare."}
        </p>
        <div
          style={{
            display: "flex",
            gap: "12px",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={() => reset()}
            className="btn btn-primary btn-sm"
          >
            Try Again
          </button>
          <Link href="/login" className="btn btn-secondary btn-sm">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
