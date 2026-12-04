"use client";

import React from "react";
import { MoonBrandIcon } from "./Icons";

export interface PortalNavItem<T extends string> {
  id: T;
  label: string;
  isActive?: boolean;
}

export function PortalNavbar<T extends string>({
  subtitle,
  navAriaLabel,
  brandIcon,
  items,
  activeId,
  profileActive,
  userInitial,
  userLabel,
  onBrandClick,
  onSelect,
  onProfileClick,
  onLogout,
}: {
  subtitle: string;
  navAriaLabel: string;
  brandIcon?: React.ReactNode;
  items: ReadonlyArray<PortalNavItem<T>>;
  activeId: string;
  profileActive: boolean;
  userInitial: string;
  userLabel: string;
  onBrandClick: () => void;
  onSelect: (id: T) => void;
  onProfileClick: () => void;
  onLogout: () => Promise<void> | void;
}) {
  return (
    <header className="header-wrapper">
      <div className="container floating-navbar">
        <button
          type="button"
          onClick={onBrandClick}
          className="brand-logo"
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
          }}
        >
          <div className="brand-icon">
            {brandIcon ?? <MoonBrandIcon size={20} />}
          </div>
          <div className="brand-text" style={{ textAlign: "left" }}>
            <span className="brand-title">CampusCare</span>
            <span className="brand-subtitle">{subtitle}</span>
          </div>
        </button>

        <nav aria-label={navAriaLabel}>
          <ul className="nav-links">
            {items.map((nav) => {
              const active = nav.isActive ?? activeId === nav.id;
              return (
                <li key={nav.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(nav.id)}
                    className={`nav-link ${active ? "active" : ""}`}
                    style={{ border: "none", cursor: "pointer" }}
                  >
                    {nav.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="nav-user">
          <button
            type="button"
            onClick={onProfileClick}
            className={`user-badge ${profileActive ? "active" : ""}`}
          >
            <div className="user-avatar">{userInitial}</div>
            <span>{userLabel}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="btn btn-outline btn-sm"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
