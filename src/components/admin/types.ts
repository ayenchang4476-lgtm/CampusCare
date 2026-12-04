export type AdminPageTab =
  | "dashboard"
  | "complaints"
  | "staff"
  | "catalog"
  | "reports"
  | "profile";

export interface CategoryBreakdownItem {
  category: string;
  count: number;
}

export interface LocationBreakdownItem {
  location: string;
  count: number;
}

export interface MostReportedSummary {
  label: string;
  note: string;
}

export const ADMIN_PAGE_META: Record<
  AdminPageTab,
  { eyebrow: string; title: string; description: string }
> = {
  dashboard: {
    eyebrow: "Campus overview",
    title: "Admin Dashboard",
    description: "A clearer view of what your campus needs.",
  },
  complaints: {
    eyebrow: "Complaint management",
    title: "Complaints",
    description: "Review submissions, assign staff owners, and track progress.",
  },
  staff: {
    eyebrow: "Your campus team",
    title: "Staff Management",
    description: "A balanced workload starts with a clear view of your team.",
  },
  catalog: {
    eyebrow: "Reference catalog",
    title: "Categories & Locations",
    description:
      "Manage active complaint categories and campus locations available to students.",
  },
  reports: {
    eyebrow: "Insights & outcomes",
    title: "Reports",
    description:
      "Understand the volume, progress, and resolution of campus concerns.",
  },
  profile: {
    eyebrow: "Account & directory",
    title: "Admin Profile & Users",
    description:
      "Update your administrator name, password, and view user profiles.",
  },
};
