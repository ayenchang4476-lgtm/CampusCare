"use client";

import React from "react";
import Link from "next/link";
import { useCampusCare } from "@/store";
import { getPortalPathForRole } from "@/lib/auth/roles";

export function Footer() {
  const { storageMode, currentUser } = useCampusCare();
  const portalHref = currentUser
    ? getPortalPathForRole(currentUser.roleName)
    : "/login";

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-brand">
            <h4>CampusCare</h4>
            <p>
              Integrated student complaint and campus aspiration service built
              with Next.js, TypeScript, Supabase &amp; CSS.
            </p>
            <div className="footer-status">
              <span
                className="status-dot"
                style={{
                  background:
                    storageMode === "supabase" ? "#10b981" : "#f59e0b",
                }}
              />
              {storageMode === "supabase"
                ? "Supabase Database & Storage Connected"
                : "Supabase Not Configured"}
            </div>
          </div>

          <div className="footer-links">
            <h5>Portal Access</h5>
            <ul>
              <li>
                <Link href={portalHref}>
                  {currentUser ? "My Portal" : "Portal Sign In"}
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer-links">
            <h5>Account &amp; Access</h5>
            <ul>
              <li>
                <Link href="/login">Sign In / Register</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} CampusCare.</p>
        </div>
      </div>
    </footer>
  );
}
