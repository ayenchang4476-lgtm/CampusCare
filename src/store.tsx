"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  formatTicketId,
} from "@/lib/formatters";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  supabase,
  SUPABASE_BUCKET,
} from "@/lib/supabase/client";
import { fetchAuthenticatedProfile } from "@/lib/auth/profile";
import {
  getPortalPathForRole,
  isAuthUserBanned,
  type UserRoleName,
} from "@/lib/auth/roles";
import {
  isStudentProfileComplete,
  validateEmailAddress,
  validateRequiredText,
  validateStaffProfileFields,
  validateStrongPassword,
  validateStudentProfileFields,
} from "@/lib/auth/validation";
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
    studentNim: string;
    faculty: string;
    studyProgram: string;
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
  if (normalized.includes("user is banned") || normalized.includes("banned")) {
    return "This account has been deactivated. Please contact a CampusCare administrator.";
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
      const client = getSupabaseBrowserClient();
      if (!user || !isSupabaseConfigured || !client) {
        clearPortalData();
        return;
      }

      setDataLoading(true);
      setDataError(null);
      try {
        const result = await fetchPortalData(client, user);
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
    const client = getSupabaseBrowserClient();
    if (!isSupabaseConfigured || !client) {
      setCurrentUser(null);
      setIsReady(true);
      return;
    }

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

        // Verify the authenticated user directly against Supabase Auth so
        // server-side ban changes (`banned_until`) are caught immediately.
        const {
          data: { user: verifiedUser },
          error: userError,
        } = await client.auth.getUser();

        if (!active) return;

        if (userError || !verifiedUser) {
          await client.auth.signOut().catch(() => undefined);
          if (!active) return;
          setCurrentUser(null);
          clearPortalData();
          setIsReady(true);
          return;
        }

        if (
          isAuthUserBanned(verifiedUser as { banned_until?: string | null })
        ) {
          await client.auth.signOut().catch(() => undefined);
          if (!active) return;
          setCurrentUser(null);
          clearPortalData();
          setIsReady(true);
          return;
        }

        const profileRes = await fetchAuthenticatedProfile(
          client,
          verifiedUser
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
          if (
            isAuthUserBanned(session.user as { banned_until?: string | null })
          ) {
            await client.auth.signOut().catch(() => undefined);
            if (!active) return;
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client) {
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

      const { data, error } = await client.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        return { ok: false, error: mapLoginError(error.message) };
      }

      if (!data.user) {
        return { ok: false, error: "Sign in failed. Please try again." };
      }

      if (isAuthUserBanned(data.user as { banned_until?: string | null })) {
        await client.auth.signOut().catch(() => undefined);
        setCurrentUser(null);
        return {
          ok: false,
          error:
            "This account has been deactivated. Please contact a CampusCare administrator.",
        };
      }

      const profileRes = await fetchAuthenticatedProfile(client, data.user);
      if (!profileRes.ok) {
        await client.auth.signOut();
        setCurrentUser(null);
        return { ok: false, error: profileRes.error };
      }

      let resolvedUser = profileRes.user;

      // Sync registration metadata to profile if a newly confirmed student signed in
      // before profile fields were populated.
      if (
        resolvedUser.roleName === "student" &&
        !isStudentProfileComplete(resolvedUser)
      ) {
        const meta = data.user.user_metadata ?? {};
        const metaNim =
          typeof meta.student_nim === "string" ? meta.student_nim.trim() : "";
        const metaFaculty =
          typeof meta.faculty === "string" ? meta.faculty.trim() : "";
        const metaProgram =
          typeof meta.study_program === "string"
            ? meta.study_program.trim()
            : "";

        if (metaNim && metaFaculty && metaProgram) {
          const syncRes = await fetch("/api/profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userName: resolvedUser.userName,
              studentNim: metaNim,
              faculty: metaFaculty,
              studyProgram: metaProgram,
            }),
          }).catch(() => null);
          if (syncRes?.ok) {
            const refreshed = await fetchAuthenticatedProfile(
              client,
              data.user
            );
            if (refreshed.ok) resolvedUser = refreshed.user;
          }
        }
      }

      setCurrentUser(resolvedUser);
      setFlash({
        type: "success",
        text: `Welcome back, ${resolvedUser.userName}!`,
      });

      return {
        ok: true,
        roleID: resolvedUser.roleID,
        roleName: resolvedUser.roleName,
        redirectPath: getPortalPathForRole(resolvedUser.roleName),
      };
    },
    []
  );

  const loginWithGoogle = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const client = getSupabaseBrowserClient();
    if (!isSupabaseConfigured || !client) {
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

    const { error } = await client.auth.signInWithOAuth({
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
      studentNim: string;
      faculty: string;
      studyProgram: string;
      userEmail: string;
      userPassword: string;
    }): Promise<RegisterResult> => {
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client) {
        return {
          ok: false,
          error:
            "Supabase is not configured. Check your environment configuration.",
        };
      }

      const profileCheck = validateStudentProfileFields({
        fullName: payload.userName,
        studentNim: payload.studentNim ?? "",
        faculty: payload.faculty ?? "",
        studyProgram: payload.studyProgram ?? "",
      });
      if (!profileCheck.ok) {
        return { ok: false, error: profileCheck.error };
      }

      const emailCheck = validateEmailAddress(payload.userEmail);
      if (!emailCheck.ok) {
        return { ok: false, error: emailCheck.error };
      }

      const passwordCheck = validateStrongPassword(payload.userPassword);
      if (!passwordCheck.ok) {
        return { ok: false, error: passwordCheck.error };
      }

      let apiRes: Response;
      try {
        apiRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userName: profileCheck.values.fullName,
            studentNim: profileCheck.values.studentNim,
            faculty: profileCheck.values.faculty,
            studyProgram: profileCheck.values.studyProgram,
            userEmail: emailCheck.value,
            userPassword: payload.userPassword,
          }),
        });
      } catch {
        return {
          ok: false,
          error: "Unable to reach the registration service. Please try again.",
        };
      }

      const json = (await apiRes.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        requiresEmailConfirmation?: boolean;
        redirectPath?: string;
        message?: string;
      };

      if (!apiRes.ok || !json.ok) {
        return {
          ok: false,
          error: json.error || "Registration failed. Please try again.",
        };
      }

      if (json.requiresEmailConfirmation) {
        return {
          ok: true,
          requiresEmailConfirmation: true,
          message:
            json.message ??
            `Account created for ${emailCheck.value}. Please check your email inbox and confirm your email address before signing in.`,
        };
      }

      // Hydrate browser client from cookies written by /api/auth/register.
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const profileRes = await fetchAuthenticatedProfile(client, user);
        if (profileRes.ok) {
          setCurrentUser(profileRes.user);
          setFlash({
            type: "success",
            text: `Welcome to CampusCare, ${profileRes.user.userName}!`,
          });
          return {
            ok: true,
            requiresEmailConfirmation: false,
            redirectPath:
              json.redirectPath ??
              getPortalPathForRole(profileRes.user.roleName),
          };
        }
      }

      return {
        ok: true,
        requiresEmailConfirmation: false,
        redirectPath: json.redirectPath ?? "/student",
      };
    },
    []
  );

  const logout = useCallback(async () => {
    const client = getSupabaseBrowserClient();
    if (isSupabaseConfigured && client) {
      await client.auth.signOut();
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) return false;

      if (currentUser.roleName === "student") {
        const check = validateStudentProfileFields({
          fullName: payload.userName,
          studentNim: payload.studentNim,
          faculty: payload.faculty,
          studyProgram: payload.studyProgram,
        });
        if (!check.ok) {
          setFlash({ type: "danger", text: check.error });
          return false;
        }
      } else if (currentUser.roleName === "staff") {
        const check = validateStaffProfileFields({
          fullName: payload.userName,
          staffTitle: payload.staffTitle,
          department: payload.department,
        });
        if (!check.ok) {
          setFlash({ type: "danger", text: check.error });
          return false;
        }
      } else {
        const check = validateRequiredText(payload.userName, "Full Name");
        if (!check.ok) {
          setFlash({ type: "danger", text: check.error });
          return false;
        }
      }

      let apiRes: Response;
      try {
        apiRes = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {
        setFlash({
          type: "danger",
          text: "Unable to reach the profile update service. Please try again.",
        });
        return false;
      }

      const json = (await apiRes.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!apiRes.ok || !json.ok) {
        setFlash({
          type: "danger",
          text: json.error || "Unable to update profile.",
        });
        return false;
      }

      const {
        data: { user },
      } = await client.auth.getUser();
      if (user) {
        const refreshed = await fetchAuthenticatedProfile(client, user);
        if (refreshed.ok) setCurrentUser(refreshed.user);
      }

      setFlash({ type: "success", text: "Profile updated successfully!" });
      return true;
    },
    [currentUser]
  );

  const updatePassword = useCallback(
    async (newPassword: string) => {
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) return false;

      const check = validateStrongPassword(newPassword);
      if (!check.ok) {
        setFlash({ type: "danger", text: check.error });
        return false;
      }

      let apiRes: Response;
      try {
        apiRes = await fetch("/api/auth/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newPassword }),
        });
      } catch {
        setFlash({
          type: "danger",
          text: "Unable to reach the password update service. Please try again.",
        });
        return false;
      }

      const json = (await apiRes.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!apiRes.ok || !json.ok) {
        setFlash({
          type: "danger",
          text: json.error || "Unable to update password.",
        });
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "You must be signed in to submit." };
      }
      if (currentUser.roleName !== "student") {
        return {
          ok: false,
          error:
            "Only students can submit complaints. Admin Preview Mode is read-only.",
        };
      }

      const res = await createStudentComplaint(client, {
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "staff") {
        return {
          ok: false,
          error:
            "Only assigned staff can submit progress updates here. Admin Preview Mode is read-only.",
        };
      }
      const target = allComplaints.find(
        (c) => c.complaintID === payload.complaintID
      );
      if (!target) {
        return { ok: false, error: "Complaint not found." };
      }

      const res = await updateStaffComplaint(client, {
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "admin") {
        return { ok: false, error: "Administrator access is required." };
      }
      const target = allComplaints.find(
        (c) => c.complaintID === payload.complaintID
      );
      if (!target) {
        return { ok: false, error: "Complaint not found." };
      }

      const res = await updateAdminComplaint(client, {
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "admin") {
        return { ok: false, error: "Administrator access is required." };
      }
      const res = await deleteAdminComplaint(client, complaintID);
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "admin") {
        return { ok: false, error: "Administrator access is required." };
      }
      const res = await deleteAdminFeedback(client, feedbackID);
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "admin") {
        return { ok: false, error: "Administrator access is required." };
      }
      const res = await saveAdminCategory(client, payload);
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "admin") {
        return { ok: false, error: "Administrator access is required." };
      }
      const res = await deleteAdminCategory(client, categoryId);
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "admin") {
        return { ok: false, error: "Administrator access is required." };
      }
      const res = await saveAdminLocation(client, payload);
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
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "admin") {
        return { ok: false, error: "Administrator access is required." };
      }
      const res = await deleteAdminLocation(client, locationId);
      if (!res.ok) return res;
      await refreshData();
      setFlash({ type: "info", text: "Location deleted." });
      return { ok: true };
    },
    [currentUser, refreshData]
  );

  const submitFeedback = useCallback(
    async (complaintID: number, rating: number, comment: string) => {
      const client = getSupabaseBrowserClient();
      if (!isSupabaseConfigured || !client || !currentUser) {
        return { ok: false, error: "Not authenticated." };
      }
      if (currentUser.roleName !== "student") {
        return {
          ok: false,
          error:
            "Only students can submit feedback. Admin Preview Mode is read-only.",
        };
      }
      const res = await submitStudentFeedback(client, {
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
    const client = getSupabaseBrowserClient();
    if (!isSupabaseConfigured || !client) return null;
    return createSignedEvidenceUrl(client, filePath);
  }, []);

  const getComplaintById = useCallback(
    (id: number) => complaints.find((c) => c.complaintID === id) ?? null,
    [complaints]
  );

  const getAnyComplaintById = useCallback(
    (id: number) => allComplaints.find((c) => c.complaintID === id) ?? null,
    [allComplaints]
  );

  const clearFlash = useCallback(() => setFlash(null), []);

  const contextValue = useMemo<CampusCareContextType>(
    () => ({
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
      clearFlash,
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
    }),
    [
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
      clearFlash,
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
    ]
  );

  return (
    <CampusCareContext.Provider value={contextValue}>
      {children}
    </CampusCareContext.Provider>
  );
}

export function useCampusCare() {
  const ctx = useContext(CampusCareContext);
  if (!ctx) throw new Error("useCampusCare must be used in CampusCareProvider");
  return ctx;
}

// Re-export formatters and shared UI primitives for backward compatibility
export {
  formatTicketId,
  formatShortDate,
  formatLongDate,
} from "@/lib/formatters";
export { StatusBadge } from "@/components/ui/StatusBadge";
export { FlashBanner } from "@/components/ui/FlashBanner";
export { Footer } from "@/components/ui/Footer";
