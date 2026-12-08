# CampusCare

CampusCare is a role-based campus complaint and aspiration management platform built with **Next.js 15 (App Router), React 19, TypeScript, CSS, and Supabase (Auth, PostgreSQL with RLS, and private Storage)**.

Designed around the **Lunar Brand Palette**:

`#060817` (Obsidian) · `#16254F` (Midnight) · `#667D9D` (Slate) · `#ACBBC6` (Muted Steel) · `#ECECEC` (Light Surface)

---

## Portals & Features

### 1. Authentication (`/login`, `/auth/callback`)
- **Supabase Auth** sign-in (email & password) and **Google OAuth** callback handling with orphaned-session cleanup and deactivated-account blocking.
- **Hardened Public Student Registration (`POST /api/auth/register`)** enforcing mandatory Full Name, Student ID (NIM), Faculty, Study Program, valid email, and strong passwords (8+ chars, uppercase, lowercase, number, and symbol) on both client and server, with automatic Student-only provisioning (`handle_new_user` trigger) and email-confirmation UX.
- **Server-side RBAC Middleware (`src/middleware.ts`)** validating sessions via `@supabase/ssr` (`auth.getUser()`), cutting off deactivated/banned accounts immediately, isolating `/student`, `/staff`, and `/admin` by role (with read-only Admin Preview support), and redirecting unauthenticated visitors to `/login`.

### 2. Student Portal (`/student`)
- **Home Overview:** Live complaint activity KPIs, quick action banner, recent reports, incomplete-profile reminder, and a 4-step complaint handling workflow.
- **Submit Complaint:** Category and campus location selectors loaded from Supabase, plus drag-and-drop / keyboard-accessible evidence uploads (JPEG, PNG, WEBP, PDF up to 10 MB) stored in a private Supabase Storage bucket.
- **History & Status:** Filter by status (`Pending`, `In Progress`, `Resolved`, `Rejected`) and search by title, location, or ticket ID.
- **Complaint Detail & Feedback:** 3-stage progress tracker, status/progress update timeline, signed-URL evidence gallery (images with lightbox + PDF document cards), and 1–5 star satisfaction feedback for resolved tickets.
- **Student Profile:** Edit mandatory full name, Student ID (NIM), faculty, and study program via server-validated `PATCH /api/profile` (`update_my_profile` RPC), and update account password with live `PasswordRequirements` validation (`POST /api/auth/password`).

### 3. Staff Portal (`/staff`)
- **Overview:** Assigned workload KPIs (`Assigned Total`, `Pending Start`, `In Progress`, `Resolved`), collapsible urgency-prioritized recent assigned tickets with `UrgencyBadge` indicators, and staff rating summary.
- **Assigned Queue:** Status and urgency filter controls plus ticket search scoped strictly to complaints assigned to the signed-in staff member.
- **Resolution & Updates:** Update complaint status, post progress notes to `complaint_updates`, attach resolution proof (validated image/PDF up to 10 MB), and review attached evidence.
- **Student Feedback:** View student ratings and reviews on resolved tickets.
- **Staff Profile:** Update full name, role title, department via server-validated `PATCH /api/profile`, and update strong passwords via `POST /api/auth/password`.

### 4. Admin Portal (`/admin`)
- **Dashboard:** Campus-wide KPIs, collapsible sections (`CollapsibleSection`), SLA/age-based `UrgencyBadge` indicators, recent submissions, urgency-prioritized "Needs your attention" queue, and resolution pipeline breakdown.
- **Complaints Management:** Search (with `/` keyboard shortcut), status/category/urgency/staff filters (with dismissible active staff filter chip), sorting (including Most Urgent), pagination, formula-safe CSV export, and detail modal to assign **active** Staff via `assign_complaint` RPC (deactivated Staff are excluded in both UI and Postgres), update status, add notes, inspect evidence/history, or delete complaints/feedback.
- **Staff Account Management (`/api/admin/staff*`):** Server-only Admin CRUD to create Staff accounts (with secure temporary password generator), edit Staff details, and deactivate/reactivate Staff via Supabase Auth ban (never deleting Staff so complaint/update/evidence history remains intact), alongside workload metrics and 1-click filtered complaint views.
- **Read-Only Portal Preview (`AdminPreviewBar`):** Inspect `/student` and `/staff` portals in read-only mode directly from the Admin sidebar or profile directory.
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

## Account Roles & Security Guarantees

| Role | How Account Is Created | Key Responsibilities & Boundaries |
| --- | --- | --- |
| **IT / Developer** | Infrastructure / Supabase operator | Provisions the initial **Admin** account via `scripts/provision-admin.mjs`, manages server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`), and maintains schema/RLS/deployment security. |
| **Admin** (`admin`) | Provisioned by IT / Developer only (never via public registration) | Triages all complaints, assigns complaints to **active** Staff via `assign_complaint()`, manages categories/locations, and manages **Staff** accounts (create, edit, deactivate/reactivate) via `/admin` without direct database access. |
| **Staff** (`staff`) | Provisioned by an authenticated **Admin** through `/admin` → Staff | Works on assigned complaints, posts progress notes (`complaint_updates`), uploads resolution proof, and views student feedback. Cannot self-register or manage accounts. |
| **Student** (`student`) | Public self-registration via `/login` (`POST /api/auth/register`) | Automatically receives the `student` role via `on_auth_user_created` (`public.handle_new_user()`). Must provide Full Name, NIM, Faculty, Study Program, Email, and a strong password. |

## Security & Resilience Highlights

- **Strict RLS & Zero Anon Table/RPC Access:** All 8 tables (`roles`, `profiles`, `complaint_categories`, `complaint_locations`, `complaints`, `evidences`, `complaint_updates`, `feedback`) enforce least-privilege `authenticated` policies, and privileged RPCs revoke `PUBLIC`/`anon` `EXECUTE`.
- **Database + Application Deactivated Staff Protection:** Staff accounts are deactivated via Supabase Auth `banned_until` (never deleted, preserving historical records). Deactivated accounts are cut off in `src/middleware.ts`, `/auth/callback`, and `src/store.tsx`, filtered out of Admin assignment UI, and rejected directly at the database level inside `public.assign_complaint()`.
- **Server-Only Privileged Key:** `SUPABASE_SERVICE_ROLE_KEY` is strictly restricted to server-only code (`src/lib/supabase/admin.ts`, `src/app/api/admin/staff/**`, `scripts/provision-admin.mjs`) and never prefixed with `NEXT_PUBLIC_`.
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

# Server-only secret — NEVER prefix with NEXT_PUBLIC_ and NEVER commit .env.local
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Never commit `.env.local` or place a `service_role` key in client code. In Vercel Production, configure `SUPABASE_SERVICE_ROLE_KEY` strictly as a server environment variable.

### 3. IT / Developer: Provision the Initial Admin Account

Admin accounts cannot be created via public registration. IT / Developer provisions the initial Admin account from a secured terminal using the server-only CLI:

1. Verify environment configuration and existing Admin count (read-only):

```bash
node scripts/provision-admin.mjs --check
```

2. Provision the initial Admin account (prompts for a strong password with hidden input, or reads `ADMIN_INITIAL_PASSWORD` from the terminal environment — CLI `--password` flags are rejected):

```bash
node scripts/provision-admin.mjs --email admin@campus.ac.id --name "CampusCare Administrator"
```

- Dynamically looks up the `admin` role ID from `public.roles` (no hardcoded role IDs).
- Refuses to create additional Admins unless `--allow-additional` is explicitly passed.
- Automatically rolls back the newly created Auth user if assigning the `admin` role fails.

### 4. Run Locally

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
├── .env.example                      # Environment variable template (public + server-only docs)
├── eslint.config.mjs                 # ESLint 9 flat config (Next.js + TypeScript)
├── next.config.ts                    # Next.js config, redirects, and security headers
├── scripts/
│   └── provision-admin.mjs           # Server-only IT/Developer initial Admin provisioning CLI
├── supabase/
│   └── schema.sql                    # 8-table least-privilege Supabase Auth + RLS schema
└── src/
    ├── middleware.ts                 # Server-side Supabase Auth, ban cutoff & RBAC route guard
    ├── store.tsx                     # Memoized CampusCare React Context provider
    ├── types/
    │   └── campuscare.ts             # Domain types & status helpers
    ├── lib/
    │   ├── formatters.ts             # Ticket/date formatters, STATUS_COLORS, safe CSV export
    │   ├── complaints/
    │   │   └── urgency.ts            # Deterministic SLA/age complaint urgency calculator
    │   ├── auth/
    │   │   ├── profile.ts            # Authenticated profile & role loader
    │   │   ├── require-admin.ts      # Server-side Admin authorization guard
    │   │   ├── roles.ts              # Role normalization, portal paths & ban checks
    │   │   └── validation.ts         # Shared client/server profile & strong password validators
    │   └── supabase/
    │       ├── admin.ts              # Server-only Supabase Admin client (SUPABASE_SERVICE_ROLE_KEY)
    │       ├── config.ts             # Normalized public env configuration
    │       ├── client.ts             # Lazy browser Supabase client
    │       ├── server.ts             # Server Supabase client (@supabase/ssr cookies)
    │       └── campuscare.ts         # Scoped Supabase CRUD, RPC, & private Storage helpers
    ├── components/
    │   ├── AdminPreviewBar.tsx       # Read-only Admin preview switcher for Student/Staff portals
    │   ├── AdminStaffManager.tsx     # Admin Staff account CRUD, edit & deactivation manager
    │   ├── CollapsibleSection.tsx    # Collapsible dashboard/portal panels
    │   ├── ComplaintDetailsShared.tsx
    │   ├── PasswordRequirements.tsx  # Live strong-password checklist
    │   ├── UrgencyBadge.tsx          # SLA/age urgency indicator badge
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
        ├── api/
        │   ├── admin/staff/          # Admin-only server Staff CRUD & ban/reactivate APIs
        │   ├── auth/register/        # Server-validated Student registration API
        │   ├── auth/password/        # Server-validated strong password update API
        │   └── profile/              # Server-validated profile update API (via RPC)
        ├── student/page.tsx
        ├── staff/page.tsx
        └── admin/page.tsx
```
