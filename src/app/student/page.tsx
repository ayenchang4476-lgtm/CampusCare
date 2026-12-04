"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCampusCare } from "@/store";
import { getPortalPathForRole } from "@/lib/auth/roles";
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

export default function StudentPortalPage() {
  const router = useRouter();
  const {
    isReady,
    dataLoading,
    currentUser,
    activeCategories,
    activeLocations,
    complaints,
    logout,
    updateProfile,
    updatePassword,
    submitComplaint,
    submitFeedback,
    getComplaintById,
    setFlash,
  } = useCampusCare();

  const [view, setView] = useState<StudentView>("home");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  useEffect(() => {
    if (!isReady) return;
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (currentUser.roleName !== "student") {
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

  if (!isReady || !currentUser || currentUser.roleName !== "student") {
    return (
      <div className="loading-screen">
        Loading CampusCare Student Portal...
      </div>
    );
  }

  const firstName = currentUser.userName.split(" ")[0] || "Student";
  const initial = firstName.charAt(0).toUpperCase();
  const activeComplaint = selectedId ? getComplaintById(selectedId) : null;

  return (
    <>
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

      <main className="main-content">
        {view === "home" && (
          <StudentHomeView
            complaints={complaints}
            dataLoading={dataLoading}
            onNavigate={goTo}
          />
        )}

        {view === "create" && (
          <StudentCreateView
            currentUser={currentUser}
            activeCategories={activeCategories}
            activeLocations={activeLocations}
            dataLoading={dataLoading}
            onSubmitComplaint={submitComplaint}
            onFlash={setFlash}
            onNavigate={goTo}
          />
        )}

        {view === "history" && (
          <StudentHistoryView
            complaints={complaints}
            dataLoading={dataLoading}
            onNavigate={goTo}
          />
        )}

        {view === "detail" && (
          <StudentDetailView
            complaint={activeComplaint}
            onSubmitFeedback={submitFeedback}
            onPreviewImage={setLightbox}
            onNavigate={goTo}
          />
        )}

        {view === "profile" && (
          <StudentProfileView
            currentUser={currentUser}
            initial={initial}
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
