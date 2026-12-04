"use client";

import React from "react";
import { useCampusCare } from "@/store";

export function FlashBanner() {
  const { flash, clearFlash, dataError } = useCampusCare();
  if (!flash && !dataError) return null;
  return (
    <div className="container">
      {flash && (
        <div className={`alert alert-${flash.type}`}>
          <span>{flash.text}</span>
          <button
            type="button"
            onClick={clearFlash}
            className="close-btn"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}
      {dataError && (
        <div className="alert alert-danger">
          <span>{dataError}</span>
        </div>
      )}
    </div>
  );
}
