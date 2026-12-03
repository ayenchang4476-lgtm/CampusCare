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
import { createClient, SupabaseClient } from "@supabase/supabase-js";

// ============================================================================
// 1. TYPES & CONSTANTS
// ============================================================================
export type ComplaintStatus = "Pending" | "Verified" | "In Progress" | "Resolved";

export interface User {
  userID: number;
  userName: string;
  userEmail: string;
  userPassword?: string;
  roleID: number; // 1 = Student, 2 = Staff, 3 = Admin
  studentNim: string | null;
  staffTitle?: string | null;
  department?: string | null;
  faculty?: string;
  studyProgram?: string;
  createdAt: string;
}

export interface Evidence {
  evidenceID: number;
  complaintID: number;
  evidenceName: string;
  evidencePath: string;
  evidenceType?: "complaint" | "resolution";
  evidenceDate: string;
}

export interface Feedback {
  feedbackID: number;
  complaintID: number;
  feedbackRating: number;
  feedbackComment: string;
  feedbackDate: string;
}

export interface Complaint {
  complaintID: number;
  studentID: number;
  staffID: number | null;
  adminID: number | null;
  complaintCategory: string;
  complaintLocation?: string;
  complaintTitle: string;
  complaintDescription: string;
  complaintStatus: ComplaintStatus;
  staffProgressNote?: string | null;
  complaintDate: string;
  resolvedDate: string | null;
  evidences?: Evidence[];
  feedback?: Feedback | null;
  staffName?: string | null;
  staffDepartment?: string | null;
  studentName?: string;
  studentNim?: string | null;
}

export interface FlashMessage {
  type: "success" | "danger" | "info";
  text: string;
}

export const COMPLAINT_CATEGORIES = [
  "Facilities",
  "IT",
  "Academic",
  "Cleanliness & Sanitation",
  "Campus Security & Safety",
  "Other",
] as const;

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  "Pending",
  "Verified",
  "In Progress",
  "Resolved",
];

// ============================================================================
// 2. SUPABASE CLIENT & SEED DATA
// ============================================================================
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SUPABASE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "campuscare-uploads";

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes("your-project-id") &&
  !supabaseAnonKey.includes("your-anon-public-key");

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const hoursAgo = (h: number) =>
  new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
const daysAgo = (d: number) =>
  new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();

const SEED_USERS: User[] = [
  {
    userID: 1,
    userName: "Gissel Karundeng",
    userEmail: "student@campuscare.ac.id",
    userPassword: "student123",
    roleID: 1,
    studentNim: "2201010199",
    faculty: "Information Technology & Science",
    studyProgram: "Information Systems",
    createdAt: daysAgo(30),
  },
  {
    userID: 3,
    userName: "Sarah Amalia",
    userEmail: "student2@campuscare.ac.id",
    userPassword: "student123",
    roleID: 1,
    studentNim: "2201010205",
    faculty: "Information Technology & Science",
    studyProgram: "Computer Science",
    createdAt: daysAgo(20),
  },
  {
    userID: 2,
    userName: "Michael Tan",
    userEmail: "staff@campuscare.ac.id",
    userPassword: "staff123",
    roleID: 2,
    studentNim: null,
    staffTitle: "Facilities Maintenance",
    department: "Facilities",
    faculty: "Facilities & Infrastructure Bureau",
    studyProgram: "Facilities Maintenance",
    createdAt: daysAgo(60),
  },
  {
    userID: 4,
    userName: "David Chen",
    userEmail: "david.staff@campuscare.ac.id",
    userPassword: "staff123",
    roleID: 2,
    studentNim: null,
    staffTitle: "IT Support Specialist",
    department: "IT",
    faculty: "Information Technology Directorate",
    studyProgram: "Network & Systems",
    createdAt: daysAgo(60),
  },
  {
    userID: 5,
    userName: "Sarah Johnson",
    userEmail: "sarah.staff@campuscare.ac.id",
    userPassword: "staff123",
    roleID: 2,
    studentNim: null,
    staffTitle: "Academic Administration",
    department: "Academic",
    faculty: "Academic Affairs Office",
    studyProgram: "Academic Administration",
    createdAt: daysAgo(60),
  },
  {
    userID: 6,
    userName: "James Wilson",
    userEmail: "james.staff@campuscare.ac.id",
    userPassword: "staff123",
    roleID: 2,
    studentNim: null,
    staffTitle: "Facilities Technician",
    department: "Facilities",
    faculty: "Facilities & Infrastructure Bureau",
    studyProgram: "Electrical & HVAC",
    createdAt: daysAgo(60),
  },
  {
    userID: 7,
    userName: "Admin User",
    userEmail: "admin@campuscare.ac.id",
    userPassword: "admin123",
    roleID: 3,
    studentNim: null,
    staffTitle: "Superadmin",
    department: "Campus Operations",
    faculty: "University Administration",
    studyProgram: "Operations Management",
    createdAt: daysAgo(90),
  },
];

const SEED_COMPLAINTS: Complaint[] = [
  {
    complaintID: 1,
    studentID: 1,
    staffID: 2,
    adminID: 7,
    complaintCategory: "Facilities",
    complaintLocation: "Science Building - Lecture Room 302",
    complaintTitle: "Air Conditioner in Lecture Room 302 Not Working",
    complaintDescription:
      "The room temperature has been uncomfortably warm during lectures for the past 2 days. Please inspect and repair the AC unit so classes can run smoothly.",
    complaintStatus: "Resolved",
    staffProgressNote:
      "Replaced faulty capacitor and recharged AC refrigerant. Room temperature verified normal at 21°C.",
    complaintDate: daysAgo(4),
    resolvedDate: daysAgo(1),
  },
  {
    complaintID: 2,
    studentID: 1,
    staffID: 5,
    adminID: 7,
    complaintCategory: "Academic",
    complaintLocation: "Academic Portal & Registrar Office",
    complaintTitle: "Delayed Grade Entry for Web Programming Course",
    complaintDescription:
      "Quiz and assignment scores from last semester have not yet appeared in the student academic portal. Kindly coordinate with the academic office for verification.",
    complaintStatus: "In Progress",
    staffProgressNote:
      "Coordinating with lecturer and registrar team to sync grade records to the portal.",
    complaintDate: daysAgo(2),
    resolvedDate: null,
  },
  {
    complaintID: 3,
    studentID: 1,
    staffID: null,
    adminID: null,
    complaintCategory: "Campus Security & Safety",
    complaintLocation: "Building B - Rear Motorcycle Parking",
    complaintTitle: "Building B Motorcycle Parking Lights Out at Night",
    complaintDescription:
      "The rear motorcycle parking area of Building B is completely dark during evening classes, creating safety concerns for students leaving late.",
    complaintStatus: "Pending",
    staffProgressNote: null,
    complaintDate: hoursAgo(5),
    resolvedDate: null,
  },
  {
    complaintID: 4,
    studentID: 3,
    staffID: 4,
    adminID: 7,
    complaintCategory: "IT",
    complaintLocation: "University Library - 2nd Floor",
    complaintTitle: "WiFi Connection Unavailable on 2nd Floor",
    complaintDescription:
      "The campus WiFi access point on the second floor of the library keeps disconnecting laptops and tablets since morning.",
    complaintStatus: "Verified",
    staffProgressNote: "Verified by admin. Scheduled router inspection today.",
    complaintDate: daysAgo(1),
    resolvedDate: null,
  },
  {
    complaintID: 5,
    studentID: 3,
    staffID: 2,
    adminID: 7,
    complaintCategory: "Cleanliness & Sanitation",
    complaintLocation: "Building C - 2nd Floor Restroom",
    complaintTitle: "Leaking Restroom Faucet on Building C 2nd Floor",
    complaintDescription:
      "Water keeps running continuously and pooling on the floor of the 2nd-floor restroom in Building C. Please send maintenance staff to fix it soon.",
    complaintStatus: "In Progress",
    staffProgressNote: "Spare valve ordered and installation underway.",
    complaintDate: daysAgo(1),
    resolvedDate: null,
  },
];

const SEED_EVIDENCES: Evidence[] = [
  {
    evidenceID: 1,
    complaintID: 1,
    evidenceName: "broken_ac_evidence.jpg",
    evidencePath: "/images/sample_evidence.svg",
    evidenceType: "complaint",
    evidenceDate: daysAgo(4),
  },
  {
    evidenceID: 2,
    complaintID: 2,
    evidenceName: "academic_portal_screenshot.png",
    evidencePath: "/images/sample_evidence.svg",
    evidenceType: "complaint",
    evidenceDate: daysAgo(2),
  },
  {
    evidenceID: 3,
    complaintID: 3,
    evidenceName: "dark_parking_condition.jpg",
    evidencePath: "/images/sample_evidence.svg",
    evidenceType: "complaint",
    evidenceDate: hoursAgo(5),
  },
  {
    evidenceID: 4,
    complaintID: 4,
    evidenceName: "library_wifi_error.png",
    evidencePath: "/images/sample_evidence.svg",
    evidenceType: "complaint",
    evidenceDate: daysAgo(1),
  },
  {
    evidenceID: 5,
    complaintID: 5,
    evidenceName: "leaking_faucet_photo.jpg",
    evidencePath: "/images/sample_evidence.svg",
    evidenceType: "complaint",
    evidenceDate: daysAgo(1),
  },
];

const SEED_FEEDBACKS: Feedback[] = [
  {
    feedbackID: 1,
    complaintID: 1,
    feedbackRating: 5,
    feedbackComment:
      "Thank you so much for the fast response! The AC in Room 302 is cool again and lectures feel much more comfortable.",
    feedbackDate: daysAgo(1),
  },
];

// ============================================================================
// 3. UNIFIED CONTEXT PROVIDER (Student + Staff + Admin)
// ============================================================================
interface DemoStore {
  users: User[];
  complaints: Complaint[];
  evidences: Evidence[];
  feedbacks: Feedback[];
}

interface CampusCareContextType {
  isReady: boolean;
  storageMode: "supabase" | "demo";
  currentUser: User | null;
  studentAccounts: User[];
  staffAccounts: User[];
  complaints: Complaint[];
  allComplaints: Complaint[];
  flash: FlashMessage | null;
  setFlash: (flash: FlashMessage | null) => void;
  clearFlash: () => void;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; roleID?: number; error?: string }>;
  loginQuickRole: (roleID: 1 | 2 | 3) => Promise<void>;
  register: (payload: {
    userName: string;
    studentNim: string;
    userEmail: string;
    userPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  switchAccount: (userID: number) => Promise<void>;
  updateProfile: (payload: {
    userName: string;
    studentNim?: string;
    staffTitle?: string;
    department?: string;
    faculty: string;
    studyProgram: string;
  }) => Promise<boolean>;
  updatePassword: (newPassword: string) => Promise<boolean>;
  submitComplaint: (payload: {
    complaintCategory: string;
    complaintLocation?: string;
    complaintTitle: string;
    complaintDescription: string;
    evidenceFile: File | null;
  }) => Promise<Complaint | null>;
  submitComplaintAsAdmin: (payload: {
    studentName: string;
    studentNim: string;
    complaintCategory: string;
    complaintLocation: string;
    complaintTitle: string;
    complaintDescription: string;
  }) => Promise<Complaint | null>;
  adminUpdateComplaint: (payload: {
    complaintID: number;
    complaintStatus: ComplaintStatus;
    staffID: number | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  staffUpdateComplaint: (payload: {
    complaintID: number;
    complaintStatus: ComplaintStatus;
    progressNote: string;
    resolutionFile: File | null;
  }) => Promise<boolean>;
  simulateStatus: (
    complaintID: number,
    status: ComplaintStatus
  ) => Promise<boolean>;
  submitFeedback: (
    complaintID: number,
    rating: number,
    comment: string
  ) => Promise<boolean>;
  getComplaintById: (id: number) => Complaint | null;
  getAnyComplaintById: (id: number) => Complaint | null;
}

const STORAGE_KEY_DATA = "campuscare_unified_store_v1";
const STORAGE_KEY_SESSION = "campuscare_session_uid_v2";
const CampusCareContext = createContext<CampusCareContextType | undefined>(
  undefined
);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function getDemoStore(): DemoStore {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_DATA);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoStore;
        if (parsed?.users?.length && Array.isArray(parsed.complaints)) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  return {
    users: SEED_USERS,
    complaints: SEED_COMPLAINTS,
    evidences: SEED_EVIDENCES,
    feedbacks: SEED_FEEDBACKS,
  };
}

export function CampusCareProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isReady, setIsReady] = useState(false);
  const [storageMode, setStorageMode] = useState<"supabase" | "demo">(
    isSupabaseConfigured ? "supabase" : "demo"
  );
  const [store, setStore] = useState<DemoStore>({
    users: SEED_USERS,
    complaints: SEED_COMPLAINTS,
    evidences: SEED_EVIDENCES,
    feedbacks: SEED_FEEDBACKS,
  });
  const [activeUserId, setActiveUserId] = useState<number | null>(1);
  const [flash, setFlash] = useState<FlashMessage | null>(null);

  const saveDemo = useCallback((next: DemoStore) => {
    setStore(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(next));
      } catch {
        // ignore quota limits
      }
    }
  }, []);

  const persistUid = useCallback((uid: number | null) => {
    setActiveUserId(uid);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        STORAGE_KEY_SESSION,
        uid === null ? "logged_out" : String(uid)
      );
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        const [uRes, cRes, eRes, fRes] = await Promise.all([
          supabase.from("user").select("*").order("userID"),
          supabase
            .from("complaint")
            .select("*")
            .order("complaintDate", { ascending: false }),
          supabase
            .from("evidence")
            .select("*")
            .order("evidenceID", { ascending: false }),
          supabase.from("feedback").select("*"),
        ]);
        if (
          !uRes.error &&
          !cRes.error &&
          !eRes.error &&
          !fRes.error &&
          uRes.data?.length
        ) {
          setStore({
            users: uRes.data as User[],
            complaints: (cRes.data ?? []) as Complaint[],
            evidences: (eRes.data ?? []) as Evidence[],
            feedbacks: (fRes.data ?? []) as Feedback[],
          });
          setStorageMode("supabase");
          return;
        }
      } catch {
        // fallback to demo mode
      }
    }
    setStore(getDemoStore());
    setStorageMode("demo");
  }, []);

  useEffect(() => {
    let active = true;
    refreshData().then(() => {
      if (!active) return;
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem(STORAGE_KEY_SESSION);
        if (saved === "logged_out") setActiveUserId(null);
        else if (saved && !Number.isNaN(Number(saved)))
          setActiveUserId(Number(saved));
      }
      setIsReady(true);
    });
    return () => {
      active = false;
    };
  }, [refreshData]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 5000);
    return () => clearTimeout(t);
  }, [flash]);

  const studentAccounts = useMemo(
    () => store.users.filter((u) => u.roleID === 1),
    [store.users]
  );
  const staffAccounts = useMemo(
    () => store.users.filter((u) => u.roleID === 2),
    [store.users]
  );

  const currentUser = useMemo(() => {
    if (activeUserId === null) return null;
    return (
      store.users.find((u) => u.userID === activeUserId) ??
      studentAccounts[0] ??
      null
    );
  }, [activeUserId, store.users, studentAccounts]);

  const allComplaints = useMemo(() => {
    return store.complaints
      .map((c) => {
        const stu = store.users.find((u) => u.userID === c.studentID);
        const stf = c.staffID
          ? store.users.find((u) => u.userID === c.staffID)
          : null;
        return {
          ...c,
          complaintLocation: c.complaintLocation ?? "Campus Main Building",
          studentName: stu?.userName ?? "Student",
          studentNim: stu?.studentNim ?? "2201010199",
          staffName: stf?.userName ?? null,
          staffDepartment: stf?.department ?? null,
          evidences: store.evidences.filter(
            (e) => e.complaintID === c.complaintID
          ),
          feedback:
            store.feedbacks.find((f) => f.complaintID === c.complaintID) ??
            null,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.complaintDate).getTime() -
          new Date(a.complaintDate).getTime()
      );
  }, [store]);

  const complaints = useMemo(
    () =>
      currentUser
        ? allComplaints.filter((c) => c.studentID === currentUser.userID)
        : [],
    [allComplaints, currentUser]
  );

  const uploadFile = useCallback(
    async (
      cid: number,
      file: File | null,
      type: "complaint" | "resolution"
    ) => {
      let path = "/images/sample_evidence.svg";
      let name =
        type === "resolution" ? "resolution_proof.svg" : "evidence_proof.svg";
      if (!file) return { name, path };
      name = file.name;
      if (storageMode === "supabase" && supabase) {
        const ext = name.split(".").pop() || "png";
        const key = `${type}_${cid}_${Date.now()}.${ext}`;
        const { error } = await supabase.storage
          .from(SUPABASE_BUCKET)
          .upload(key, file, { upsert: true });
        if (!error) {
          return {
            name,
            path: supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(key).data
              .publicUrl,
          };
        }
      }
      if (file.type.startsWith("image/")) {
        try {
          path = await readFileAsDataUrl(file);
        } catch {
          path = "/images/sample_evidence.svg";
        }
      }
      return { name, path };
    },
    [storageMode]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const user = store.users.find(
        (u) =>
          u.userEmail.toLowerCase() === email.trim().toLowerCase() &&
          (u.userPassword ?? "student123") === password
      );
      if (!user)
        return {
          ok: false,
          error: "Incorrect email or password. Please try again.",
        };
      persistUid(user.userID);
      setFlash({ type: "success", text: `Welcome back, ${user.userName}!` });
      return { ok: true, roleID: user.roleID };
    },
    [store.users, persistUid]
  );

  const loginQuickRole = useCallback(
    async (roleID: 1 | 2 | 3) => {
      const target = store.users.find((u) => u.roleID === roleID);
      if (!target) return;
      persistUid(target.userID);
      const label = roleID === 1 ? "Student" : roleID === 2 ? "Staff" : "Admin";
      setFlash({
        type: "success",
        text: `Signed in as ${label}: ${target.userName}!`,
      });
    },
    [store.users, persistUid]
  );

  const register = useCallback(
    async (payload: {
      userName: string;
      studentNim: string;
      userEmail: string;
      userPassword: string;
    }) => {
      const email = payload.userEmail.trim().toLowerCase();
      if (store.users.some((u) => u.userEmail.toLowerCase() === email)) {
        return { ok: false, error: "Email is already registered." };
      }
      if (storageMode === "supabase" && supabase) {
        const { error } = await supabase.from("user").insert({
          userName: payload.userName.trim(),
          userEmail: email,
          userPassword: payload.userPassword,
          roleID: 1,
          studentNim: payload.studentNim.trim(),
        });
        if (!error) {
          await refreshData();
          setFlash({
            type: "success",
            text: "Registration successful! Please sign in.",
          });
          return { ok: true };
        }
      }
      const nextId = store.users.reduce((m, u) => Math.max(m, u.userID), 0) + 1;
      saveDemo({
        ...store,
        users: [
          ...store.users,
          {
            userID: nextId,
            userName: payload.userName.trim(),
            userEmail: email,
            userPassword: payload.userPassword,
            roleID: 1,
            studentNim: payload.studentNim.trim(),
            faculty: "Information Technology & Science",
            studyProgram: "Information Systems",
            createdAt: new Date().toISOString(),
          },
        ],
      });
      setFlash({
        type: "success",
        text: "Registration successful! Please sign in.",
      });
      return { ok: true };
    },
    [store, storageMode, refreshData, saveDemo]
  );

  const logout = useCallback(() => {
    persistUid(null);
    setFlash({ type: "info", text: "You have signed out of CampusCare." });
  }, [persistUid]);

  const switchAccount = useCallback(
    async (userID: number) => {
      const target = store.users.find((u) => u.userID === userID);
      if (!target) return;
      persistUid(target.userID);
      setFlash({
        type: "success",
        text: `Switched account to ${target.userName}!`,
      });
    },
    [store.users, persistUid]
  );

  const updateProfile = useCallback(
    async (payload: {
      userName: string;
      studentNim?: string;
      staffTitle?: string;
      department?: string;
      faculty: string;
      studyProgram: string;
    }) => {
      if (!currentUser) return false;
      if (storageMode === "supabase" && supabase) {
        const { error } = await supabase
          .from("user")
          .update({
            userName: payload.userName.trim(),
            studentNim: payload.studentNim?.trim() ?? currentUser.studentNim,
            staffTitle: payload.staffTitle ?? currentUser.staffTitle ?? null,
            department: payload.department ?? currentUser.department ?? null,
            faculty: payload.faculty.trim(),
            studyProgram: payload.studyProgram.trim(),
          })
          .eq("userID", currentUser.userID);
        if (!error) {
          await refreshData();
          setFlash({ type: "success", text: "Profile updated in Supabase!" });
          return true;
        }
      }
      saveDemo({
        ...store,
        users: store.users.map((u) =>
          u.userID === currentUser.userID
            ? {
                ...u,
                ...payload,
                userName: payload.userName.trim(),
              }
            : u
        ),
      });
      setFlash({ type: "success", text: "Profile updated successfully!" });
      return true;
    },
    [currentUser, storageMode, store, refreshData, saveDemo]
  );

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (!currentUser) return false;
      if (storageMode === "supabase" && supabase) {
        const { error } = await supabase
          .from("user")
          .update({ userPassword: newPassword })
          .eq("userID", currentUser.userID);
        if (!error) {
          await refreshData();
          setFlash({ type: "success", text: "Password updated in Supabase!" });
          return true;
        }
      }
      saveDemo({
        ...store,
        users: store.users.map((u) =>
          u.userID === currentUser.userID
            ? { ...u, userPassword: newPassword }
            : u
        ),
      });
      setFlash({ type: "success", text: "Password updated successfully!" });
      return true;
    },
    [currentUser, storageMode, store, refreshData, saveDemo]
  );

  const submitComplaint = useCallback(
    async (payload: {
      complaintCategory: string;
      complaintLocation?: string;
      complaintTitle: string;
      complaintDescription: string;
      evidenceFile: File | null;
    }) => {
      if (!currentUser) return null;
      const now = new Date().toISOString();
      const loc = payload.complaintLocation?.trim() || "Campus Main Building";

      if (storageMode === "supabase" && supabase) {
        const { data, error } = await supabase
          .from("complaint")
          .insert({
            studentID: currentUser.userID,
            complaintCategory: payload.complaintCategory,
            complaintLocation: loc,
            complaintTitle: payload.complaintTitle.trim(),
            complaintDescription: payload.complaintDescription.trim(),
            complaintStatus: "Pending",
            complaintDate: now,
          })
          .select()
          .single();
        if (!error && data) {
          const up = await uploadFile(
            data.complaintID,
            payload.evidenceFile,
            "complaint"
          );
          await supabase.from("evidence").insert({
            complaintID: data.complaintID,
            evidenceName: up.name,
            evidencePath: up.path,
            evidenceType: "complaint",
            evidenceDate: now,
          });
          await refreshData();
          setFlash({
            type: "success",
            text: `Submitted ticket ${formatTicketId(data.complaintID)}!`,
          });
          return data as Complaint;
        }
      }

      const nextId =
        store.complaints.reduce((m, c) => Math.max(m, c.complaintID), 0) + 1;
      const nextEvId =
        store.evidences.reduce((m, e) => Math.max(m, e.evidenceID), 0) + 1;
      const up = await uploadFile(nextId, payload.evidenceFile, "complaint");
      const created: Complaint = {
        complaintID: nextId,
        studentID: currentUser.userID,
        staffID: null,
        adminID: null,
        complaintCategory: payload.complaintCategory,
        complaintLocation: loc,
        complaintTitle: payload.complaintTitle.trim(),
        complaintDescription: payload.complaintDescription.trim(),
        complaintStatus: "Pending",
        staffProgressNote: null,
        complaintDate: now,
        resolvedDate: null,
      };
      saveDemo({
        ...store,
        complaints: [created, ...store.complaints],
        evidences: [
          {
            evidenceID: nextEvId,
            complaintID: nextId,
            evidenceName: up.name,
            evidencePath: up.path,
            evidenceType: "complaint",
            evidenceDate: now,
          },
          ...store.evidences,
        ],
      });
      setFlash({
        type: "success",
        text: `Submitted ticket ${formatTicketId(nextId)}!`,
      });
      return created;
    },
    [currentUser, storageMode, store, uploadFile, refreshData, saveDemo]
  );

  const submitComplaintAsAdmin = useCallback(
    async (payload: {
      studentName: string;
      studentNim: string;
      complaintCategory: string;
      complaintLocation: string;
      complaintTitle: string;
      complaintDescription: string;
    }) => {
      const now = new Date().toISOString();
      let stu = store.users.find(
        (u) =>
          u.roleID === 1 &&
          (u.studentNim === payload.studentNim.trim() ||
            u.userName.toLowerCase() ===
              payload.studentName.trim().toLowerCase())
      );
      const usersCopy = [...store.users];
      if (!stu) {
        stu = {
          userID: usersCopy.reduce((m, u) => Math.max(m, u.userID), 0) + 1,
          userName: payload.studentName.trim(),
          userEmail: `${payload.studentNim.trim()}@campuscare.ac.id`,
          userPassword: "student123",
          roleID: 1,
          studentNim: payload.studentNim.trim(),
          faculty: "General Campus Student",
          studyProgram: "Undergraduate",
          createdAt: now,
        };
        usersCopy.push(stu);
      }
      const nextId =
        store.complaints.reduce((m, c) => Math.max(m, c.complaintID), 0) + 1;
      const created: Complaint = {
        complaintID: nextId,
        studentID: stu.userID,
        staffID: null,
        adminID: 7,
        complaintCategory: payload.complaintCategory,
        complaintLocation: payload.complaintLocation.trim(),
        complaintTitle: payload.complaintTitle.trim(),
        complaintDescription: payload.complaintDescription.trim(),
        complaintStatus: "Pending",
        complaintDate: now,
        resolvedDate: null,
      };
      saveDemo({
        ...store,
        users: usersCopy,
        complaints: [created, ...store.complaints],
      });
      setFlash({
        type: "success",
        text: `Ticket ${formatTicketId(nextId)} created.`,
      });
      return created;
    },
    [store, saveDemo]
  );

  const adminUpdateComplaint = useCallback(
    async (payload: {
      complaintID: number;
      complaintStatus: ComplaintStatus;
      staffID: number | null;
    }) => {
      if (
        ["In Progress", "Resolved"].includes(payload.complaintStatus) &&
        !payload.staffID
      ) {
        return {
          ok: false,
          error:
            "Assign a staff member before starting or resolving this complaint.",
        };
      }
      const resolvedDate =
        payload.complaintStatus === "Resolved"
          ? new Date().toISOString()
          : null;
      if (storageMode === "supabase" && supabase) {
        const { error } = await supabase
          .from("complaint")
          .update({
            complaintStatus: payload.complaintStatus,
            staffID: payload.staffID,
            adminID: 7,
            resolvedDate,
          })
          .eq("complaintID", payload.complaintID);
        if (!error) {
          await refreshData();
          setFlash({
            type: "success",
            text: `${formatTicketId(payload.complaintID)} updated.`,
          });
          return { ok: true };
        }
      }
      saveDemo({
        ...store,
        complaints: store.complaints.map((c) =>
          c.complaintID === payload.complaintID
            ? {
                ...c,
                complaintStatus: payload.complaintStatus,
                staffID: payload.staffID,
                adminID: 7,
                resolvedDate,
              }
            : c
        ),
      });
      setFlash({
        type: "success",
        text: `${formatTicketId(payload.complaintID)} updated.`,
      });
      return { ok: true };
    },
    [storageMode, store, refreshData, saveDemo]
  );

  const staffUpdateComplaint = useCallback(
    async (payload: {
      complaintID: number;
      complaintStatus: ComplaintStatus;
      progressNote: string;
      resolutionFile: File | null;
    }) => {
      const now = new Date().toISOString();
      const resolvedDate = payload.complaintStatus === "Resolved" ? now : null;
      let nextEvidences = [...store.evidences];
      if (payload.resolutionFile) {
        const up = await uploadFile(
          payload.complaintID,
          payload.resolutionFile,
          "resolution"
        );
        if (storageMode === "supabase" && supabase) {
          await supabase.from("evidence").insert({
            complaintID: payload.complaintID,
            evidenceName: up.name,
            evidencePath: up.path,
            evidenceType: "resolution",
            evidenceDate: now,
          });
        }
        nextEvidences = [
          {
            evidenceID:
              nextEvidences.reduce((m, e) => Math.max(m, e.evidenceID), 0) + 1,
            complaintID: payload.complaintID,
            evidenceName: up.name,
            evidencePath: up.path,
            evidenceType: "resolution",
            evidenceDate: now,
          },
          ...nextEvidences,
        ];
      }
      if (storageMode === "supabase" && supabase) {
        const { error } = await supabase
          .from("complaint")
          .update({
            complaintStatus: payload.complaintStatus,
            staffProgressNote: payload.progressNote.trim(),
            resolvedDate,
          })
          .eq("complaintID", payload.complaintID);
        if (!error) {
          await refreshData();
          setFlash({
            type: "success",
            text: `Saved update for ${formatTicketId(payload.complaintID)}.`,
          });
          return true;
        }
      }
      saveDemo({
        ...store,
        complaints: store.complaints.map((c) =>
          c.complaintID === payload.complaintID
            ? {
                ...c,
                complaintStatus: payload.complaintStatus,
                staffProgressNote: payload.progressNote.trim(),
                resolvedDate,
              }
            : c
        ),
        evidences: nextEvidences,
      });
      setFlash({
        type: "success",
        text: `Saved update for ${formatTicketId(payload.complaintID)}.`,
      });
      return true;
    },
    [storageMode, store, uploadFile, refreshData, saveDemo]
  );

  const simulateStatus = useCallback(
    async (complaintID: number, status: ComplaintStatus) => {
      const resolvedDate =
        status === "Resolved" ? new Date().toISOString() : null;
      const staffID = status === "Pending" ? null : 2;
      if (storageMode === "supabase" && supabase) {
        await supabase
          .from("complaint")
          .update({ complaintStatus: status, resolvedDate, staffID })
          .eq("complaintID", complaintID);
        await refreshData();
      } else {
        saveDemo({
          ...store,
          complaints: store.complaints.map((c) =>
            c.complaintID === complaintID
              ? {
                  ...c,
                  complaintStatus: status,
                  resolvedDate,
                  staffID: staffID ?? c.staffID,
                }
              : c
          ),
        });
      }
      setFlash({ type: "info", text: `Status updated to "${status}".` });
      return true;
    },
    [storageMode, store, refreshData, saveDemo]
  );

  const submitFeedback = useCallback(
    async (complaintID: number, rating: number, comment: string) => {
      const now = new Date().toISOString();
      if (storageMode === "supabase" && supabase) {
        await supabase.from("feedback").upsert({
          complaintID,
          feedbackRating: rating,
          feedbackComment: comment.trim(),
          feedbackDate: now,
        });
        await refreshData();
      } else {
        const exists = store.feedbacks.some(
          (f) => f.complaintID === complaintID
        );
        saveDemo({
          ...store,
          feedbacks: exists
            ? store.feedbacks.map((f) =>
                f.complaintID === complaintID
                  ? {
                      ...f,
                      feedbackRating: rating,
                      feedbackComment: comment.trim(),
                      feedbackDate: now,
                    }
                  : f
              )
            : [
                ...store.feedbacks,
                {
                  feedbackID:
                    store.feedbacks.reduce(
                      (m, f) => Math.max(m, f.feedbackID),
                      0
                    ) + 1,
                  complaintID,
                  feedbackRating: rating,
                  feedbackComment: comment.trim(),
                  feedbackDate: now,
                },
              ],
        });
      }
      setFlash({ type: "success", text: "Thank you! Feedback saved." });
      return true;
    },
    [storageMode, store, refreshData, saveDemo]
  );

  const getComplaintById = useCallback(
    (id: number) =>
      complaints.find((c) => c.complaintID === id) ?? null,
    [complaints]
  );

  const getAnyComplaintById = useCallback(
    (id: number) =>
      allComplaints.find((c) => c.complaintID === id) ?? null,
    [allComplaints]
  );

  return (
    <CampusCareContext.Provider
      value={{
        isReady,
        storageMode,
        currentUser,
        studentAccounts,
        staffAccounts,
        complaints,
        allComplaints,
        flash,
        setFlash,
        clearFlash: () => setFlash(null),
        login,
        loginQuickRole,
        register,
        logout,
        switchAccount,
        updateProfile,
        updatePassword,
        submitComplaint,
        submitComplaintAsAdmin,
        adminUpdateComplaint,
        staffUpdateComplaint,
        simulateStatus,
        submitFeedback,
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
// 4. SHARED UI COMPONENTS (StatusBadge, FlashBanner, Footer)
// ============================================================================
export function StatusBadge({
  status,
  large = false,
}: {
  status: ComplaintStatus;
  large?: boolean;
}) {
  const map: Record<ComplaintStatus, { cls: string; text: string }> = {
    Pending: {
      cls: "badge-pending",
      text: large ? "Pending Review" : "Pending",
    },
    Verified: {
      cls: "badge-verified",
      text: large ? "Verified by Admin" : "Verified",
    },
    "In Progress": {
      cls: "badge-in-progress",
      text: large ? "Handled by Staff" : "In Progress",
    },
    Resolved: { cls: "badge-resolved", text: "Resolved" },
  };
  const cfg = map[status];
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
  const { flash, clearFlash } = useCampusCare();
  if (!flash) return null;
  return (
    <div className="container">
      <div className={`alert alert-${flash.type}`}>
        <span>{flash.text}</span>
        <button type="button" onClick={clearFlash} className="close-btn">
          ✕
        </button>
      </div>
    </div>
  );
}

export function Footer() {
  const { storageMode } = useCampusCare();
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
                : "Demo Mode Active (Ready to Connect Supabase)"}
            </div>
          </div>

          <div className="footer-links">
            <h5>Connected Portals</h5>
            <ul>
              <li>
                <Link href="/student">Student Portal</Link>
              </li>
              <li>
                <Link href="/staff">Staff Operations Portal</Link>
              </li>
              <li>
                <Link href="/admin">Admin Management Portal</Link>
              </li>
            </ul>
          </div>

          <div className="footer-links">
            <h5>Account &amp; Access</h5>
            <ul>
              <li>
                <Link href="/login">Sign In / Register</Link>
              </li>
              <li>
                <Link href="/login">Switch Portal Role</Link>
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
