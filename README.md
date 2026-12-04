# CampusCare

CampusCare is a role-based campus complaint and aspiration management platform built with **Next.js 15 (App Router), React 19, TypeScript, CSS, and Supabase (Auth, PostgreSQL with RLS, and private Storage)**.

Designed around the **Lunar Brand Palette**:

`#060817` (Obsidian) · `#16254F` (Midnight) · `#667D9D` (Slate) · `#ACBBC6` (Muted Steel) · `#ECECEC` (Light Surface)

---

## Portals & Features

### 1. Authentication (`/login`, `/auth/callback`)
- **Supabase Auth** sign-in (email & password) and **Google OAuth** callback handling.
- **Public Student Registration** with automatic server-side profile provisioning (`handle_new_user` trigger) and email-confirmation UX.
- **Server-side RBAC Middleware (`src/middleware.ts`)** validating sessions via `@supabase/ssr` (`auth.getUser()`), isolating `/student`, `/staff`, and `/admin` by role, and redirecting unauthenticated visitors to `/login`.

### 2. Student Portal (`/student`)
- **Home Overview:** Live complaint activity KPIs, quick action banner, recent reports, and a 4-step complaint handling workflow.
- **Submit Complaint:** Category and campus location selectors loaded from Supabase, plus drag-and-drop / keyboard-accessible evidence uploads (JPEG, PNG, WEBP, PDF up to 10 MB) stored in a private Supabase Storage bucket.
- **History & Status:** Filter by status (`Pending`, `In Progress`, `Resolved`, `Rejected`) and search by title, location, or ticket ID.
- **Complaint Detail & Feedback:** 3-stage progress tracker, status/progress update timeline, signed-URL evidence gallery (images with lightbox + PDF document cards), and 1–5 star satisfaction feedback for resolved tickets.
- **Student Profile:** Edit full name, Student ID (NIM), faculty, and study program via `update_my_profile` RPC, and update account password.

### 3. Staff Portal (`/staff`)
- **Overview:** Assigned workload KPIs (`Assigned Total`, `Pending Start`, `In Progress`, `Resolved`), recent assigned tickets, and staff rating summary.
- **Assigned Queue:** Status filter tabs and ticket search scoped strictly to complaints assigned to the signed-in staff member.
- **Resolution & Updates:** Update complaint status, post progress notes to `complaint_updates`, attach resolution proof (validated image/PDF up to 10 MB), and review attached evidence.
- **Student Feedback:** View student ratings and reviews on resolved tickets.
- **Staff Profile:** Update full name, role title, department (via `update_my_profile` RPC), and password.

### 4. Admin Portal (`/admin`)
- **Dashboard:** Campus-wide KPIs, recent submissions, oldest-first "Needs your attention" queue, and resolution pipeline breakdown.
- **Complaints Management:** Search (with `/` keyboard shortcut), status/category/staff filters (with dismissible active staff filter chip), sorting, pagination, formula-safe CSV export, and detail modal to assign staff via `assign_complaint` RPC, update status, add notes, inspect evidence/history, or delete complaints/feedback.
- **Staff Management:** Workload overview cards per staff member with 1-click filtered complaint views.
- **Categories & Locations Catalog:** Create, edit, activate/deactivate, and delete `complaint_categories` and `complaint_locations`.
- **Reports:** Resolution rate, status distribution, leading/tied category breakdown, and top campus locations.
- **Profile & Users:** Update admin name/password and view registered profiles under Admin RLS.

---

## Tech Stack

- **Framework:** Next.js `15` (App Router) + React `19` + TypeScript `5`
- **Backend & Auth:** Supabase Auth (`@supabase/supabase-js`, `@supabase/ssr`) + PostgreSQL with Row Level Security (RLS)
- **File Storage:** Private Supabase Storage bucket (`complaint-evidence`) with short-lived signed URLs
- **Styling:** Responsive pure CSS (`src/app/globals.css`)
- **Linting & Checks:** ESLint `9` (`eslint-config-next` flat config) + TypeScript strict mode (`tsc --noEmit`)

---

## Security & Resilience Highlights

- **Strict RLS & Zero Anon Table Access:** All 8 tables (`roles`, `profiles`, `complaint_categories`, `complaint_locations`, `complaints`, `evidences`, `complaint_updates`, `feedback`) enforce least-privilege `authenticated` policies.
- **Server-Side Session & Role Enforcement:** `src/middleware.ts` checks `supabase.auth.getUser()` and resolves roles from `profiles` + `roles` on every protected route request.
- **Private Evidence Storage:** Uploads validate MIME type & 10 MB limit, clean up orphaned files if DB metadata inserts fail, and render through 1-hour signed URLs with URL scheme validation.
- **Hardened Exports & Headers:** Admin CSV exports neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`, tab/newline), and `next.config.ts` serves `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **Error Recovery:** Dedicated `src/app/error.tsx` and `src/app/not-found.tsx` boundaries.

---

## Getting Started

### 1. Install Dependencies

```bash
npm ci
```

### 2. Configure Supabase

1. Create or open your Supabase project.
2. Review and apply the reference schema in `supabase/schema.sql` (sets up the 8 tables, `handle_new_user()` trigger, least-privilege RLS policies, and the private `complaint-evidence` storage bucket).
   > Note: If you are connecting to an already-provisioned CampusCare Supabase project, do not overwrite live tables or policies.
3. Configure your Auth redirect URLs in Supabase Dashboard (`Authentication → URL Configuration`) to include:
   - `http://localhost:3000/auth/callback`
   - Your deployed production URL's `/auth/callback`
4. Copy `.env.example` to `.env.local` and fill in your public Supabase credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET=complaint-evidence
```

Never commit `.env.local` or place a `service_role` key in client code.

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (unauthenticated visitors redirect to `/login`).

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production bundle |
| `npm run start` | Start the production server |
| `npm run typecheck` | Run TypeScript type checks (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository (`eslint .`) |

---

## Project Structure

```text
CampusCare/
├── .env.example                      # Environment variable template
├── eslint.config.mjs                 # ESLint 9 flat config (Next.js + TypeScript)
├── next.config.ts                    # Next.js config, redirects, and security headers
├── supabase/
│   └── schema.sql                    # 8-table least-privilege Supabase Auth + RLS schema
└── src/
    ├── middleware.ts                 # Server-side Supabase Auth & RBAC route guard
    ├── store.tsx                     # Memoized CampusCare React Context provider
    ├── types/
    │   └── campuscare.ts             # Domain types & status helpers
    ├── lib/
    │   ├── formatters.ts             # Ticket/date formatters, STATUS_COLORS, safe CSV export
    │   ├── auth/
    │   │   ├── profile.ts            # Authenticated profile & role loader
    │   │   └── roles.ts              # Role normalization & portal path mapping
    │   └── supabase/
    │       ├── config.ts             # Normalized public env configuration
    │       ├── client.ts             # Lazy browser Supabase client
    │       ├── server.ts             # Server Supabase client (@supabase/ssr cookies)
    │       └── campuscare.ts         # Scoped Supabase CRUD, RPC, & private Storage helpers
    ├── components/
    │   ├── ComplaintDetailsShared.tsx
    │   ├── ui/                       # StatusBadge, FlashBanner, Footer, PortalNavbar, ChangePasswordCard, EvidenceLightbox, Icons
    │   ├── student/                  # StudentHomeView, StudentCreateView, StudentHistoryView, StudentDetailView, StudentProfileView
    │   ├── staff/                    # StaffOverviewView, StaffAssignedView, StaffDetailView, StaffFeedbackView, StaffProfileView
    │   └── admin/                    # AdminSidebar, AdminTopbar, AdminDashboardTab, AdminComplaintsTab, AdminStaffTab, AdminCatalogTab, AdminReportsTab, AdminProfileTab, AdminComplaintModal
    └── app/
        ├── layout.tsx
        ├── globals.css               # Lunar palette + responsive mobile/desktop styles
        ├── error.tsx                 # Runtime error boundary
        ├── not-found.tsx             # Branded 404 page
        ├── login/page.tsx
        ├── auth/callback/route.ts    # OAuth & email confirmation callback
        ├── student/page.tsx
        ├── staff/page.tsx
        └── admin/page.tsx
```
