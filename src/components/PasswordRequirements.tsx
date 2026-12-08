"use client";

import React from "react";
import {
  getPasswordChecklist,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/validation";

export function PasswordRequirements({ password }: { password: string }) {
  const c = getPasswordChecklist(password);
  const items = [
    { key: "len", met: c.minLength, label: `At least ${PASSWORD_MIN_LENGTH} characters` },
    { key: "upper", met: c.hasUppercase, label: "One uppercase letter (A–Z)" },
    { key: "lower", met: c.hasLowercase, label: "One lowercase letter (a–z)" },
    { key: "num", met: c.hasNumber, label: "One number (0–9)" },
    { key: "spec", met: c.hasSpecial, label: "One special character (!@#$...)" },
  ];

  return (
    <ul className="password-checklist" aria-label="Password requirements">
      {items.map((item) => (
        <li
          key={item.key}
          className={
            password.length === 0
              ? "pw-req-idle"
              : item.met
              ? "pw-req-met"
              : "pw-req-unmet"
          }
        >
          <span aria-hidden="true">
            {password.length === 0 ? "•" : item.met ? "✓" : "✕"}
          </span>
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
