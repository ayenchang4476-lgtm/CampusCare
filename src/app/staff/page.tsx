"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCampusCare, type AuthenticatedProfile } from "@/store";
import { getPortalPathForRole, normalizeRoleName } from "@/lib/auth/roles";
import { AdminPreviewBar } from "@/components/AdminPreviewBar";
import { FlashBanner } from "@/components/ui/FlashBanner";
import { Footer } from "@/components/ui/Footer";
import { WrenchBrandIcon } from "@/components/ui/Icons";
import { PortalNavbar } from "@/components/ui/PortalNavbar";
import { EvidenceLightbox } from "@/components/ui/EvidenceLightbox";
import {
  StaffOverviewView,
  type StaffView,
} from "@/components/staff/StaffOverviewView";
import { StaffAssignedView } from "@/components/staff/StaffAssignedView";
import { StaffDetailView } from "@/components/staff/StaffDetailView";
import {
  StaffFeedbackView,
  type ComplaintWithFeedback,
} from "@/components/staff/StaffFeedbackView";
import { StaffProfileView } from "@/components/staff/StaffProfileView";

function StaffPortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    isReady,
    dataLoading,
    currentUser,
    allComplaints,
    allProfiles,
    updateProfile,
    updatePassword,
    staffUpdateComplaint,
    logout,
    setFlash,
  } = useCampusCare();

  const [view, setView] = useState<StaffView>("overview");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const isAdminPreview = currentUser?.roleName === "admin";
  const requestedUserId = searchParams.get("as");

  const staffProfiles = useMemo(
    () =>
      allProfiles.filter((p) => normalizeRoleName(null, p.role_id) === "staff"),
    [allProfiles]
  );

  const previewStaffProfile = useMemo(() => {
    if (!isAdminPreview) return null;
    if (requestedUserId) {
      const exact = staffProfiles.find((p) => p.id === requestedUserId);
      if (exact) return exact;
    }
    return staffProfiles[0] ?? null;
  }, [isAdminPreview, requestedUserId, staffProfiles]);

  const activeStaff = useMemo<AuthenticatedProfile | null>(() => {
    if (!currentUser) return null;
    if (currentUser.roleName === "staff") return currentUser;
    if (currentUser.roleName === "admin") {
      if (previewStaffProfile) {
        return {
          id: previewStaffProfile.id,
          userName: previewStaffProfile.full_name?.trim() || "Staff Member",
          userEmail: "Staff Account (Admin Preview)",
          roleID: previewStaffProfile.role_id,
          roleName: "staff",
          studentNim: previewStaffProfile.student_nim,
          staffTitle: previewStaffProfile.staff_title,
          department: previewStaffProfile.department,
          faculty: previewStaffProfile.faculty,
          studyProgram: previewStaffProfile.study_program,
          createdAt: previewStaffProfile.created_at,
        };
      }
      return {
        id: "",
        userName: "Staff Preview",
        userEmail: "No staff accounts found",
        roleID: 2,
        roleName: "staff",
        studentNim: null,
        staffTitle: null,
        department: null,
        faculty: null,
        studyProgram: null,
        createdAt: "",
      };
    }
    return null;
  }, [currentUser, previewStaffProfile]);

  useEffect(() => {
    if (!isReady) return;
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (currentUser.roleName !== "staff" && currentUser.roleName !== "admin") {
      router.replace(getPortalPathForRole(currentUser.roleName));
    }
  }, [isReady, currentUser, router]);

  const staffComplaints = useMemo(
    () =>
      activeStaff?.id
        ? allComplaints.filter((c) => c.staffID === activeStaff.id)
        : [],
    [allComplaints, activeStaff]
  );

  const feedbackList = useMemo(
    () =>
      staffComplaints.filter(
        (c): c is ComplaintWithFeedback =>
          c.complaintStatus === "resolved" && c.feedback !== null
      ),
    [staffComplaints]
  );

  const avgRating = feedbackList.length
    ? (
        feedbackList.reduce((sum, c) => sum + c.feedback.feedbackRating, 0) /
        feedbackList.length
      ).toFixed(1)
    : "—";

  const goTo = (next: StaffView, id?: number) => {
    if (id !== undefined) {
      setSelectedId(id);
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (
    !isReady ||
    !currentUser ||
    !activeStaff ||
    (currentUser.roleName !== "staff" && currentUser.roleName !== "admin")
  ) {
    return (
      <div className="loading-screen">Loading CampusCare Staff Portal...</div>
    );
  }

  const firstName = activeStaff.userName.split(" ")[0] || "Staff";
  const initial = firstName.charAt(0).toUpperCase();
  const selected = selectedId
    ? staffComplaints.find((c) => c.complaintID === selectedId) ?? null
    : null;

  return (
    <>
      {isAdminPreview && (
        <AdminPreviewBar
          portalType="staff"
          profiles={staffProfiles}
          selectedUserId={previewStaffProfile?.id ?? null}
          onSelectUser={(userId) => {
            setSelectedId(null);
            if (view === "detail") setView("overview");
            router.replace(`/staff?as=${encodeURIComponent(userId)}`);
          }}
          adminName={currentUser.userName}
        />
      )}

      <PortalNavbar
        subtitle="Staff Operations"
        navAriaLabel="Staff navigation"
        brandIcon={<WrenchBrandIcon size={20} />}
        items={[
          { id: "overview", label: "Overview" },
          {
            id: "assigned",
            label: "Assigned Queue",
            isActive: view === "assigned" || view === "detail",
          },
          { id: "feedback", label: "Student Feedback" },
        ]}
        activeId={view}
        profileActive={view === "profile"}
        userInitial={initial}
        userLabel={firstName}
        onBrandClick={() => goTo("overview")}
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
        {view === "overview" && (
          <StaffOverviewView
            activeStaff={activeStaff}
            staffComplaints={staffComplaints}
            dataLoading={dataLoading}
            avgRating={avgRating}
            feedbackCount={feedbackList.length}
            onNavigate={goTo}
          />
        )}

        {view === "assigned" && (
          <StaffAssignedView
            activeStaff={activeStaff}
            staffComplaints={staffComplaints}
            dataLoading={dataLoading}
            onNavigate={goTo}
          />
        )}

        {view === "detail" && (
          <StaffDetailView
            selected={selected}
            isAdminPreview={isAdminPreview}
            onStaffUpdate={staffUpdateComplaint}
            onFlash={setFlash}
            onPreviewImage={setLightbox}
            onNavigate={goTo}
          />
        )}

        {view === "feedback" && (
          <StaffFeedbackView
            feedbackList={feedbackList}
            avgRating={avgRating}
            onNavigate={goTo}
          />
        )}

        {view === "profile" && (
          <StaffProfileView
            activeStaff={activeStaff}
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

export default function StaffPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="loading-screen">Loading CampusCare Staff Portal...</div>
      }
    >
      <StaffPortalContent />
    </Suspense>
  );
}
