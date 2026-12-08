"use client";

import React from "react";
import {
  AdminStaffManager,
  type ManagedStaffRecord,
} from "@/components/AdminStaffManager";
import type { FlashMessage } from "@/store";
import type { Complaint, StaffAccountOption } from "@/types/campuscare";

export function AdminStaffTab({
  staffAccounts,
  allComplaints,
  onViewStaffComplaints,
  onRefreshStore,
  onStaffStatusChange,
  onFlash,
}: {
  staffAccounts: StaffAccountOption[];
  allComplaints: Complaint[];
  onViewStaffComplaints: (staffId: string) => void;
  onRefreshStore: () => Promise<void>;
  onStaffStatusChange: (staff: ManagedStaffRecord[]) => void;
  onFlash: (flash: FlashMessage) => void;
}) {
  return (
    <AdminStaffManager
      staffAccounts={staffAccounts}
      allComplaints={allComplaints}
      onViewAssignedComplaints={onViewStaffComplaints}
      onRefreshStore={onRefreshStore}
      onStaffStatusChange={onStaffStatusChange}
      onFlash={onFlash}
    />
  );
}
