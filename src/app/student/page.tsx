"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCampusCare, type AuthenticatedProfile } from "@/store";
import { getPortalPathForRole, normalizeRoleName } from "@/lib/auth/roles";
import { getMissingStudentProfileFields } from "@/lib/auth/validation";
import { AdminPreviewBar } from "@/components/AdminPreviewBar";
import { FlashBanner } from "@/components/ui/FlashBanner";
import { Footer } from "@/components/ui/Footer";
import { PortalNavbar } from "@/components/ui/PortalNavbar";
import { EvidenceLightbox } from "@/components/ui/EvidenceLightbox";
import {
  StudentHomeView,
  type StudentView,
} from "@/components/student/StudentHomeView";
import { StudentCreateView } from "@/components/student/StudentCreateView";
import { StudentHistoryView } from "@/components/student/StudentHistoryView";
import { StudentDetailView } from "@/components/student/StudentDetailView";
import { StudentProfileView } from "@/components/student/StudentProfileView";

function StudentPortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    isReady,
    dataLoading,
    currentUser,
    activeCategories,
    activeLocations,
    complaints,
    allComplaints,
    allProfiles,
    logout,
    updateProfile,
    updatePassword,
    submitComplaint,
    submitFeedback,
    setFlash,
  } = useCampusCare();

  const [view, setView] = useState<StudentView>("home");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const isAdminPreview = currentUser?.roleName === "admin";
  const requestedUserId = searchParams.get("as");

  const studentProfiles = useMemo(
    () =>
      allProfiles.filter(
        (p) => normalizeRoleName(null, p.role_id) === "student"
      ),
    [allProfiles]
  );

  const previewStudentProfile = useMemo(() => {
    if (!isAdminPreview) return null;
    if (requestedUserId) {
      const exact = studentProfiles.find((p) => p.id === requestedUserId);
      if (exact) return exact;
    }
    return studentProfiles[0] ?? null;
  }, [isAdminPreview, requestedUserId, studentProfiles]);

  const viewedUser = useMemo<AuthenticatedProfile | null>(() => {
    if (!currentUser) return null;
    if (currentUser.roleName === "student") return currentUser;
    if (currentUser.roleName === "admin") {
      if (previewStudentProfile) {
        return {
          id: previewStudentProfile.id,
          userName: previewStudentProfile.full_name?.trim() || "Student",
          userEmail: "Student Account (Admin Preview)",
          roleID: previewStudentProfile.role_id,
          roleName: "student",
          studentNim: previewStudentProfile.student_nim,
          staffTitle: previewStudentProfile.staff_title,
          department: previewStudentProfile.department,
          faculty: previewStudentProfile.faculty,
          studyProgram: previewStudentProfile.study_program,
          createdAt: previewStudentProfile.created_at,
        };
      }
      return {
        id: "",
        userName: "Student Preview",
        userEmail: "No student accounts found",
        roleID: 1,
        roleName: "student",
        studentNim: null,
        staffTitle: null,
        department: null,
        faculty: null,
        studyProgram: null,
        createdAt: "",
      };
    }
    return null;
  }, [currentUser, previewStudentProfile]);

  const viewedComplaints = useMemo(() => {
    if (!isAdminPreview) return complaints;
    if (!previewStudentProfile) return [];
    return allComplaints.filter((c) => c.studentID === previewStudentProfile.id);
  }, [isAdminPreview, complaints, previewStudentProfile, allComplaints]);

  useEffect(() => {
    if (!isReady) return;
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (
      currentUser.roleName !== "student" &&
      currentUser.roleName !== "admin"
    ) {
      router.replace(getPortalPathForRole(currentUser.roleName));
    }
  }, [isReady, currentUser, router]);

  const goTo = (next: StudentView, id?: number) => {
    if (id !== undefined) {
      setSelectedId(id);
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (
    !isReady ||
    !currentUser ||
    !viewedUser ||
    (currentUser.roleName !== "student" && currentUser.roleName !== "admin")
  ) {
    return (
      <div className="loading-screen">
        Loading CampusCare Student Portal...
      </div>
    );
  }

  const firstName = viewedUser.userName.split(" ")[0] || "Student";
  const initial = firstName.charAt(0).toUpperCase();
  const activeComplaint = selectedId
    ? viewedComplaints.find((c) => c.complaintID === selectedId) ?? null
    : null;
  const missingProfileFields = isAdminPreview
    ? []
    : getMissingStudentProfileFields(viewedUser);

  return (
    <>
      {isAdminPreview && (
        <AdminPreviewBar
          portalType="student"
          profiles={studentProfiles}
          selectedUserId={previewStudentProfile?.id ?? null}
          onSelectUser={(userId) => {
            setSelectedId(null);
            if (view === "detail") setView("home");
            router.replace(`/student?as=${encodeURIComponent(userId)}`);
          }}
          adminName={currentUser.userName}
        />
      )}

      <PortalNavbar
        subtitle="Student Portal"
        navAriaLabel="Main navigation"
        items={[
          { id: "home", label: "Home" },
          { id: "create", label: "Submit Complaint" },
          {
            id: "history",
            label: "History & Status",
            isActive: view === "history" || view === "detail",
          },
        ]}
        activeId={view}
        profileActive={view === "profile"}
        userInitial={initial}
        userLabel={firstName}
        onBrandClick={() => goTo("home")}
        onSelect={(id) => goTo(id)}
        onProfileClick={() => goTo("profile")}
        onLogout={async () => {
          await logout();
          router.replace("/login");
          router.refresh();
        }}
      />

      <FlashBanner />

      {missingProfileFields.length > 0 && view !== "profile" && (
        <div className="container" style={{ marginTop: "12px" }}>
          <div
            className="alert alert-danger"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <span>
              Your student profile is missing required fields:{" "}
              <strong>{missingProfileFields.join(", ")}</strong>. Please update
              your profile to keep your academic information complete.
            </span>
            <button
              type="button"
              onClick={() => goTo("profile")}
              className="btn btn-primary btn-sm"
            >
              Complete Profile
            </button>
          </div>
        </div>
      )}

      <main className="main-content">
        {view === "home" && (
          <StudentHomeView
            complaints={viewedComplaints}
            dataLoading={dataLoading}
            onNavigate={goTo}
          />
        )}

        {view === "create" && (
          <StudentCreateView
            currentUser={viewedUser}
            activeCategories={activeCategories}
            activeLocations={activeLocations}
            dataLoading={dataLoading}
            isAdminPreview={isAdminPreview}
            onSubmitComplaint={submitComplaint}
            onFlash={setFlash}
            onNavigate={goTo}
          />
        )}

        {view === "history" && (
          <StudentHistoryView
            complaints={viewedComplaints}
            dataLoading={dataLoading}
            onNavigate={goTo}
          />
        )}

        {view === "detail" && (
          <StudentDetailView
            complaint={activeComplaint}
            isAdminPreview={isAdminPreview}
            onSubmitFeedback={submitFeedback}
            onPreviewImage={setLightbox}
            onNavigate={goTo}
          />
        )}

        {view === "profile" && (
          <StudentProfileView
            currentUser={viewedUser}
            initial={initial}
            isAdminPreview={isAdminPreview}
            onUpdateProfile={updateProfile}
            onUpdatePassword={updatePassword}
            onFlash={setFlash}
            onNavigate={goTo}
          />
        )}
      </main>

      <EvidenceLightbox imageUrl={lightbox} onClose={() => setLightbox(null)} />
      <Footer />
    </>
  );
}

export default function StudentPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="loading-screen">
          Loading CampusCare Student Portal...
        </div>
      }
    >
      <StudentPortalContent />
    </Suspense>
  );
}
