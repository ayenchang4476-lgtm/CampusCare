import React from "react";
import { CampusCareLogoMark } from "./AuthIcons";

/**
 * Compact top CampusCare brand header matching the Student Portal identity.
 */
export function AuthBranding() {
  return (
    <header className="cc-brand-header">
      <div className="cc-brand-lockup">
        <span className="cc-brand-emblem">
          <CampusCareLogoMark size={20} />
        </span>
        <div className="cc-brand-text">
          <span className="cc-brand-name">CampusCare</span>
          <span className="cc-brand-subtitle">STUDENT PORTAL</span>
        </div>
      </div>
    </header>
  );
}
