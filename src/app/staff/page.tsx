"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCampusCare } from "@/store";
import { getPortalPathForRole } from "@/lib/auth/roles";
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

export default function StaffPortalPage() {
  const router = useRouter();
  const {
    isReady,
    dataLoading,
    currentUser,
    allComplaints,
    updateProfile,
    updatePassword,
    staffUpdateComplaint,
    getAnyComplaintById,
    logout,
    setFlash,
  } = useCampusCare();

  const [view, setView] = useState<StaffView>("overview");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const activeStaff = currentUser?.roleName === "staff" ? currentUser : null;

  useEffect(() => {
    if (!isReady) return;
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (currentUser.roleName !== "staff") {
      router.replace(getPortalPathForRole(currentUser.roleName));
    }
  }, [isReady, currentUser, router]);

  const staffComplaints = useMemo(
    () =>
      activeStaff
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

  if (!isReady || !activeStaff) {
    return (
      <div className="loading-screen">Loading CampusCare Staff Portal...</div>
    );
  }

  const firstName = activeStaff.userName.split(" ")[0] || "Staff";
  const initial = firstName.charAt(0).toUpperCase();
  const selected = selectedId ? getAnyComplaintById(selectedId) : null;

  return (
    <>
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
