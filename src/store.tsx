"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_BUCKET,
} from "@/lib/supabase/client";
import { fetchAuthenticatedProfile } from "@/lib/auth/profile";
import { getPortalPathForRole, type UserRoleName } from "@/lib/auth/roles";
import {
  createSignedEvidenceUrl,
  createStudentComplaint,
  deleteAdminCategory,
  deleteAdminComplaint,
  deleteAdminFeedback,
  deleteAdminLocation,
  fetchPortalData,
  saveAdminCategory,
  saveAdminLocation,
  submitStudentFeedback,
  updateAdminComplaint,
  updateMyProfileRpc,
  updateStaffComplaint,
} from "@/lib/supabase/campuscare";
import {
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type AuthenticatedProfile,
  type Complaint,
  type ComplaintCategory,
  type ComplaintLocation,
  type DbComplaintStatus,
  type Evidence,
  type Feedback,
  type ProfileRecord,
  type StaffAccountOption,
} from "@/types/campuscare";

export { isSupabaseConfigured, supabase, SUPABASE_BUCKET };
export {
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_STATUS_OPTIONS,
  getStatusLabel,
  type AuthenticatedProfile,
  type Complaint,
  type ComplaintCategory,
  type ComplaintLocation,
  type DbComplaintStatus as ComplaintStatus,
  type Evidence,
  type Feedback,
  type ProfileRecord,
  type StaffAccountOption,
};

export interface FlashMessage {
  type: "success" | "danger" | "info";
  text: string;
}

export interface LoginResult {
  ok: boolean;
  roleID?: number;
  roleName?: UserRoleName;
  redirectPath?: string;
  error?: string;
}

export interface RegisterResult {
  ok: boolean;
  requiresEmailConfirmation?: boolean;
  redirectPath?: string;
  message?: string;
  error?: string;
}

interface CampusCareContextType {
  isReady: boolean;
  dataLoading: boolean;
  dataError: string | null;
  storageMode: "supabase" | "demo";
  currentUser: AuthenticatedProfile | null;
  categories: ComplaintCategory[];
  activeCategories: ComplaintCategory[];
  locations: ComplaintLocation[];
  activeLocations: ComplaintLocation[];
  staffAccounts: StaffAccountOption[];
  allProfiles: ProfileRecord[];
  complaints: Complaint[];
  allComplaints: Complaint[];
  flash: FlashMessage | null;
  setFlash: (flash: FlashMessage | null) => void;
  clearFlash: () => void;
  refreshData: () => Promise<void>;
  login: (email: string, password: string) => Promise<LoginResult>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  register: (payload: {
    userName: string;
    studentNim?: string;
    userEmail: string;
    userPassword: string;
  }) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  updateProfile: (payload: {
    userName: string;
    studentNim?: string | null;
    faculty?: string | null;
    studyProgram?: string | null;
    staffTitle?: string | null;
    department?: string | null;
  }) => Promise<boolean>;
  updatePassword: (newPassword: string) => Promise<boolean>;
  submitComplaint: (payload: {
    categoryId: number;
    locationId: number;
    complaintTitle: string;
    complaintDescription: string;
    evidenceFile: File | null;
  }) => Promise<{ ok: boolean; complaintId?: number; error?: string }>;
  adminUpdateComplaint: (payload: {
    complaintID: number;
    complaintStatus: DbComplaintStatus;
    staffID: string;
    progressNote?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  adminDeleteComplaint: (
    complaintID: number
  ) => Promise<{ ok: boolean; error?: string }>;
  adminDeleteFeedback: (
    feedbackID: number
  ) => Promise<{ ok: boolean; error?: string }>;
  adminSaveCategory: (payload: {
    categoryId?: number;
    categoryName: string;
    description: string;
    isActive: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  adminDeleteCategory: (
    categoryId: number
  ) => Promise<{ ok: boolean; error?: string }>;
  adminSaveLocation: (payload: {
    locationId?: number;
    locationName: string;
    locationDescription: string;
    isActive: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  adminDeleteLocation: (
    locationId: number
  ) => Promise<{ ok: boolean; error?: string }>;
  staffUpdateComplaint: (payload: {
    complaintID: number;
    complaintStatus: DbComplaintStatus;
    progressNote: string;
    resolutionFile: File | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  submitFeedback: (
    complaintID: number,
    rating: number,
    comment: string
  ) => Promise<{ ok: boolean; error?: string }>;
  getSignedEvidenceUrl: (filePath: string) => Promise<string | null>;
  getComplaintById: (id: number) => Complaint | null;
  getAnyComplaintById: (id: number) => Complaint | null;
}

const CampusCareContext = createContext<CampusCareContextType | undefined>(
  undefined
);

function mapLoginError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Incorrect email or password. Please try again.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email address before signing in. Check your inbox for the verification link.";
  }
  return message || "Unable to sign in. Please try again.";
}

export function CampusCareProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isReady, setIsReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [storageMode] = useState<"supabase" | "demo">(
    isSupabaseConfigured ? "supabase" : "demo"
  );
  const [currentUser, setCurrentUser] = useState<AuthenticatedProfile | null>(
    null
  );

  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [locations, setLocations] = useState<ComplaintLocation[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccountOption[]>([]);
  const [allProfiles, setAllProfiles] = useState<ProfileRecord[]>([]);
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [flash, setFlash] = useState<FlashMessage | null>(null);

  const clearPortalData = useCallback(() => {
    setCategories([]);
    setLocations([]);
    setStaffAccounts([]);
    setAllProfiles([]);
    setAllComplaints([]);
    setDataError(null);
  }, []);

  const loadDataForUser = useCallback(
    async (user: AuthenticatedProfile | null) => {
      if (!user || !isSupabaseConfigured || !supabase) {
        clearPortalData();
        return;
      }

      setDataLoading(true);
      setDataError(null);
      try {
        const result = await fetchPortalData(supabase, user);
        setCategories(result.categories);
        setLocations(result.locations);
        setAllComplaints(result.complaints);
        setStaffAccounts(result.staffAccounts);
        setAllProfiles(result.profiles);
        if (result.errors.length > 0) {
          setDataError(result.errors.join(" | "));
        }
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : "Failed to load portal data."
        );
      } finally {
        setDataLoading(false);
      }
    },
    [clearPortalData]
  );

  const refreshData = useCallback(async () => {
    await loadDataForUser(currentUser);
  }, [currentUser, loadDataForUser]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCurrentUser(null);
      setIsReady(true);
      return;
    }

    const client = supabase;
    let active = true;

    const loadInitialSession = async () => {
      try {
        const {
          data: { session },
        } = await client.auth.getSession();

        if (!active) return;

        if (!session?.user) {
          setCurrentUser(null);
          clearPortalData();
          setIsReady(true);
          return;
        }

        const profileRes = await fetchAuthenticatedProfile(
          client,
          session.user
        );
        if (!active) return;

        if (profileRes.ok) {
          setCurrentUser(profileRes.user);
        } else {
          setCurrentUser(null);
          clearPortalData();
        }
      } catch {
        if (active) {
          setCurrentUser(null);
          clearPortalData();
        }
      } finally {
        if (active) setIsReady(true);
      }
    };

    loadInitialSession();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;

      if (event === "SIGNED_OUT" || !session?.user) {
        if (active) {
          setCurrentUser(null);
          clearPortalData();
          setIsReady(true);
        }
        return;
      }

      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        void (async () => {
          const profileRes = await fetchAuthenticatedProfile(
            client,
            session.user
          );
          if (!active) return;
          if (profileRes.ok) {
            setCurrentUser(profileRes.user);
          } else {
            setCurrentUser(null);
            clearPortalData();
          }
          setIsReady(true);
        })();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [clearPortalData]);

  useEffect(() => {
    if (!isReady) return;
    if (currentUser) {
      void loadDataForUser(currentUser);
    } else {
      clearPortalData();
    }
  }, [isReady, currentUser, loadDataForUser, clearPortalData]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 6000);
    return () => clearTimeout(t);
  }, [flash]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active),
    [categories]
  );
  const activeLocations = useMemo(
    () => locations.filter((l) => l.is_active),
    [locations]
  );

  const complaints = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.roleName === "student") {
      return allComplaints.filter((c) => c.studentID === currentUser.id);
    }
    return allComplaints;
  }, [allComplaints, currentUser]);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error:
            "Supabase is not configured. Check your environment configuration.",
        };
      }

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        return { ok: false, error: "Please enter both email and password." };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        return { ok: false, error: mapLoginError(error.message) };
      }

      if (!data.user) {
        return { ok: false, error: "Sign in failed. Please try again." };
      }

      const profileRes = await fetchAuthenticatedProfile(supabase, data.user);
      if (!profileRes.ok) {
        await supabase.auth.signOut();
        setCurrentUser(null);
        return { ok: false, error: profileRes.error };
      }

      setCurrentUser(profileRes.user);
      setFlash({
        type: "success",
        text: `Welcome back, ${profileRes.user.userName}!`,
      });

      return {
        ok: true,
        roleID: profileRes.user.roleID,
        roleName: profileRes.user.roleName,
        redirectPath: getPortalPathForRole(profileRes.user.roleName),
      };
    },
    []
  );

  const loginWithGoogle = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error:
          "Supabase is not configured. Check your environment configuration.",
      };
    }

    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback`
        : undefined;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: redirectTo ? { redirectTo } : undefined,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || "Unable to start Google sign-in.",
      };
    }

    return { ok: true };
  }, []);

  const register = useCallback(
    async (payload: {
      userName: string;
      studentNim?: string;
      userEmail: string;
      userPassword: string;
    }): Promise<RegisterResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error:
            "Supabase is not configured. Check your environment configuration.",
        };
      }

      const fullName = payload.userName.trim();
      const email = payload.userEmail.trim().toLowerCase();
      const password = payload.userPassword;

      if (!fullName) {
        return { ok: false, error: "Please enter your full name." };
      }
      if (!email) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (password.length < 6) {
        return {
          ok: false,
          error: "Password must be at least 6 characters long.",
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return {
          ok: false,
          error:
            "An account with this email already exists. Please sign in or check your inbox for confirmation.",
        };
      }

      if (!data.session) {
        const confirmationText = `Account created for ${email}. Please check your email inbox and confirm your email address before signing in.`;
        return {
          ok: true,
          requiresEmailConfirmation: true,
          message: confirmationText,
        };
      }

      if (data.user) {
        const profileRes = await fetchAuthenticatedProfile(supabase, data.user);
        if (profileRes.ok) {
          setCurrentUser(profileRes.user);
          setFlash({
            type: "success",
            text: `Welcome to CampusCare, ${profileRes.user.userName}!`,
          });
          return {
            ok: true,
            requiresEmailConfirmation: false,
            redirectPath: getPortalPathForRole(profileRes.user.roleName),
          };
        }
      }

      return {
        ok: true,
        requiresEmailConfirmation: true,
        message:
          "Registration succeeded. Please confirm your email if prompted, then sign in.",
      };
    },
    []
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    clearPortalData();
    setFlash({ type: "info", text: "You have signed out of CampusCare." });
  }, [clearPortalData]);

  const updateProfile = useCallback(
    async (payload: {
      userName: string;
      studentNim?: string | null;
      faculty?: string | null;
      studyProgram?: string | null;
      staffTitle?: string | null;
      department?: string | null;
    }) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) return false;

      const isStudent = currentUser.roleName === "student";
      const isStaff = currentUser.roleName === "staff";

      const res = await updateMyProfileRpc(supabase, {
        fullName: payload.userName,
        studentNim: isStudent ? payload.studentNim : null,
        faculty: isStudent ? payload.faculty : null,
        studyProgram: isStudent ? payload.studyProgram : null,
        staffTitle: isStaff ? payload.staffTitle : null,
        department: isStaff ? payload.department : null,
      });

      if (!res.ok) {
        setFlash({ type: "danger", text: res.error });
        return false;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const refreshed = await fetchAuthenticatedProfile(supabase, user);
        if (refreshed.ok) setCurrentUser(refreshed.user);
      }

      setFlash({ type: "success", text: "Profile updated successfully!" });
      return true;
    },
    [currentUser]
  );

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) return false;
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setFlash({ type: "danger", text: error.message });
        return false;
      }
      setFlash({ type: "success", text: "Password updated successfully!" });
      return true;
    },
    [currentUser]
  );

  const submitComplaint = useCallback(
    async (payload: {
      categoryId: number;
      locationId: number;
      complaintTitle: string;
      complaintDescription: string;
      evidenceFile: File | null;
    }) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "You must be signed in to submit." };
      }

      const res = await createStudentComplaint(supabase, {
        studentId: currentUser.id,
        categoryId: payload.categoryId,
        locationId: payload.locationId,
        title: payload.complaintTitle,
        description: payload.complaintDescription,
        evidenceFile: payload.evidenceFile,
      });

      if (!res.ok) {
        await refreshData();
        setFlash({ type: "danger", text: res.error });
        return { ok: false, error: res.error };
      }

      await refreshData();
      if (res.warning) {
        setFlash({ type: "info", text: res.warning });
      } else {
        setFlash({
          type: "success",
          text: `Submitted ticket ${formatTicketId(res.complaintId)}!`,
        });
      }
      return { ok: true, complaintId: res.complaintId };
    },
    [currentUser, refreshData]
  );

  const staffUpdateComplaint = useCallback(
    async (payload: {
      complaintID: number;
      complaintStatus: DbComplaintStatus;
      progressNote: string;
      resolutionFile: File | null;
    }) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const target = allComplaints.find(
        (c) => c.complaintID === payload.complaintID
      );
      if (!target) {
        return { ok: false, error: "Complaint not found." };
      }

      const res = await updateStaffComplaint(supabase, {
        staffId: currentUser.id,
        complaint: target,
        nextStatus: payload.complaintStatus,
        progressNote: payload.progressNote,
        resolutionFile: payload.resolutionFile,
      });

      if (!res.ok) {
        await refreshData();
        setFlash({ type: "danger", text: res.error });
        return { ok: false, error: res.error };
      }

      await refreshData();
      setFlash({
        type: "success",
        text: `Saved update for ${formatTicketId(payload.complaintID)}.`,
      });
      return { ok: true };
    },
    [currentUser, allComplaints, refreshData]
  );

  const adminUpdateComplaint = useCallback(
    async (payload: {
      complaintID: number;
      complaintStatus: DbComplaintStatus;
      staffID: string;
      progressNote?: string;
    }) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const target = allComplaints.find(
        (c) => c.complaintID === payload.complaintID
      );
      if (!target) {
        return { ok: false, error: "Complaint not found." };
      }

      const res = await updateAdminComplaint(supabase, {
        adminId: currentUser.id,
        complaint: target,
        nextStaffId: payload.staffID,
        nextStatus: payload.complaintStatus,
        progressNote: payload.progressNote ?? "",
      });

      if (!res.ok) {
        await refreshData();
        return { ok: false, error: res.error };
      }

      await refreshData();
      setFlash({
        type: "success",
        text: `${formatTicketId(payload.complaintID)} updated.`,
      });
      return { ok: true };
    },
    [currentUser, allComplaints, refreshData]
  );

  const adminDeleteComplaint = useCallback(
    async (complaintID: number) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const res = await deleteAdminComplaint(supabase, complaintID);
      if (!res.ok) {
        setFlash({ type: "danger", text: res.error });
        return res;
      }
      await refreshData();
      setFlash({
        type: "info",
        text: `Complaint ${formatTicketId(complaintID)} deleted.`,
      });
      return { ok: true };
    },
    [currentUser, refreshData]
  );

  const adminDeleteFeedback = useCallback(
    async (feedbackID: number) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const res = await deleteAdminFeedback(supabase, feedbackID);
      if (!res.ok) {
        setFlash({ type: "danger", text: res.error });
        return res;
      }
      await refreshData();
      setFlash({ type: "info", text: "Feedback deleted." });
      return { ok: true };
    },
    [currentUser, refreshData]
  );

  const adminSaveCategory = useCallback(
    async (payload: {
      categoryId?: number;
      categoryName: string;
      description: string;
      isActive: boolean;
    }) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const res = await saveAdminCategory(supabase, payload);
      if (!res.ok) return res;
      await refreshData();
      setFlash({
        type: "success",
        text: payload.categoryId ? "Category updated." : "Category created.",
      });
      return { ok: true };
    },
    [currentUser, refreshData]
  );

  const adminDeleteCategory = useCallback(
    async (categoryId: number) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const res = await deleteAdminCategory(supabase, categoryId);
      if (!res.ok) return res;
      await refreshData();
      setFlash({ type: "info", text: "Category deleted." });
      return { ok: true };
    },
    [currentUser, refreshData]
  );

  const adminSaveLocation = useCallback(
    async (payload: {
      locationId?: number;
      locationName: string;
      locationDescription: string;
      isActive: boolean;
    }) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const res = await saveAdminLocation(supabase, payload);
      if (!res.ok) return res;
      await refreshData();
      setFlash({
        type: "success",
        text: payload.locationId ? "Location updated." : "Location created.",
      });
      return { ok: true };
    },
    [currentUser, refreshData]
  );

  const adminDeleteLocation = useCallback(
    async (locationId: number) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const res = await deleteAdminLocation(supabase, locationId);
      if (!res.ok) return res;
      await refreshData();
      setFlash({ type: "info", text: "Location deleted." });
      return { ok: true };
    },
    [currentUser, refreshData]
  );

  const submitFeedback = useCallback(
    async (complaintID: number, rating: number, comment: string) => {
      if (!isSupabaseConfigured || !supabase || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      const res = await submitStudentFeedback(supabase, {
        complaintId: complaintID,
        rating,
        comment,
      });
      if (!res.ok) {
        setFlash({ type: "danger", text: res.error });
        return res;
      }
      await refreshData();
      setFlash({ type: "success", text: "Thank you! Feedback saved." });
      return { ok: true };
    },
    [currentUser, refreshData]
  );

  const getSignedEvidenceUrl = useCallback(async (filePath: string) => {
    if (!isSupabaseConfigured || !supabase) return null;
    return createSignedEvidenceUrl(supabase, filePath);
  }, []);

  const getComplaintById = useCallback(
    (id: number) => complaints.find((c) => c.complaintID === id) ?? null,
    [complaints]
  );

  const getAnyComplaintById = useCallback(
    (id: number) => allComplaints.find((c) => c.complaintID === id) ?? null,
    [allComplaints]
  );

  return (
    <CampusCareContext.Provider
      value={{
        isReady,
        dataLoading,
        dataError,
        storageMode,
        currentUser,
        categories,
        activeCategories,
        locations,
        activeLocations,
        staffAccounts,
        allProfiles,
        complaints,
        allComplaints,
        flash,
        setFlash,
        clearFlash: () => setFlash(null),
        refreshData,
        login,
        loginWithGoogle,
        register,
        logout,
        updateProfile,
        updatePassword,
        submitComplaint,
        adminUpdateComplaint,
        adminDeleteComplaint,
        adminDeleteFeedback,
        adminSaveCategory,
        adminDeleteCategory,
        adminSaveLocation,
        adminDeleteLocation,
        staffUpdateComplaint,
        submitFeedback,
        getSignedEvidenceUrl,
        getComplaintById,
        getAnyComplaintById,
      }}
    >
      {children}
    </CampusCareContext.Provider>
  );
}

export function useCampusCare() {
  const ctx = useContext(CampusCareContext);
  if (!ctx) throw new Error("useCampusCare must be used in CampusCareProvider");
  return ctx;
}

export const formatTicketId = (id: number) =>
  `#CMP-${String(id).padStart(4, "0")}`;

export const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const formatLongDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// ============================================================================
// SHARED UI COMPONENTS (StatusBadge, FlashBanner, Footer)
// ============================================================================
export function StatusBadge({
  status,
  large = false,
}: {
  status: DbComplaintStatus;
  large?: boolean;
}) {
  const map: Record<DbComplaintStatus, { cls: string; text: string }> = {
    pending: {
      cls: "badge-pending",
      text: large ? "Pending Review" : "Pending",
    },
    in_progress: {
      cls: "badge-in-progress",
      text: large ? "In Progress" : "In Progress",
    },
    resolved: { cls: "badge-resolved", text: "Resolved" },
    rejected: { cls: "badge-rejected", text: "Rejected" },
  };
  const cfg = map[status] ?? map.pending;
  return (
    <span
      className={`status-badge ${cfg.cls}`}
      style={large ? { fontSize: "14px", padding: "8px 20px" } : undefined}
    >
      <span className="status-dot" />
      {cfg.text}
    </span>
  );
}

export function FlashBanner() {
  const { flash, clearFlash, dataError } = useCampusCare();
  if (!flash && !dataError) return null;
  return (
    <div className="container">
      {flash && (
        <div className={`alert alert-${flash.type}`}>
          <span>{flash.text}</span>
          <button type="button" onClick={clearFlash} className="close-btn">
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
