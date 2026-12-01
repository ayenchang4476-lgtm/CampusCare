# CampusCare — Staff Portal (Next.js / TypeScript / Supabase / CSS)

This repository implements the **Staff module** for **CampusCare**, converted from Laravel/PHP to **Next.js (App Router) + TypeScript + Supabase + CSS**, preserving the **Lunar** color palette (`#060817`, `#16254F`, `#667D9D`, `#ACBBC6`, `#ECECEC`) and clean homepage layout.

## Features

- **Home Overview** (`/` & `/staff/home`): Workload KPIs (`Assigned`, `In Progress`, `Resolved`), Recent Assigned Complaints list, and Staff Summary sidebar.
- **Assigned Complaints** (`/staff/complaints`): Status filters, search (`<search>`), and complaint cards scoped to the active Staff member.
- **Complaint Detail & Resolution** (`/staff/complaints/[id]`): View details, preview evidence in a native `<dialog>` lightbox, record work progress updates, attach resolution proof, and mark complaints as Resolved.
- **Student Feedback** (`/staff/feedback`): Ratings summary and student comments on resolved complaints.
- **Staff Profile** (`/staff/profile`): Update staff profile details, avatar, and password.

## Running Locally

### Quick Start (Built-in Demo Mode)
Runs out of the box with seeded CampusCare data (no database setup required):

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Connecting to Supabase

1. Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql) in the **Supabase SQL Editor**.
2. Create your Auth users in **Authentication → Users** (e.g. `nadia.staff@campuscare.edu`, `raka.staff@campuscare.edu`, etc.), then run [supabase/seed.sql](supabase/seed.sql).
3. Copy `.env.local.example` to `.env.local` and fill in your credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET=campuscare-uploads
   ```
4. Restart `npm run dev` — the portal automatically switches from Demo Mode to live Supabase Auth, PostgreSQL, and Storage.

> The previous PHP/Laravel codebase is archived in `_legacy-laravel/` for reference.
