
# CampusCare — Student & Staff Portal

CampusCare is a student complaint and aspiration management platform built with **Next.js App Router, TypeScript, Supabase (PostgreSQL & Storage), and CSS**.

The application combines Student and Staff modules with a consistent **Lunar Brand Palette**:

`#060817` · `#16254F` · `#667D9D` · `#ACBBC6` · `#ECECEC`

## Features

### 1. Student Portal

- **Home Overview:** Complaint statistics, quick complaint submission, recent reports, and a four-step complaint handling infographic.
- **Create Complaint:** Select complaint categories, provide incident details, and upload photo/PDF evidence using drag and drop.
- **Complaint History:** Filter complaints by Pending, In Progress, and Resolved status, with search by complaint ID or keywords.
- **Complaint Tracking:** View a three-stage progress timeline, status updates, and supporting evidence.
- **Student Feedback:** Submit star ratings (1–5) and reviews after complaints are resolved.
- **Student Profile:** View and edit student information, manage passwords, and switch between demo student accounts.

### 2. Staff Portal

- **Home Overview:** Workload KPIs (Assigned, In Progress, Resolved), recent assigned complaints, and staff summary.
- **Assigned Complaints:** Filter complaints by status, search complaints, and view reports assigned to the active staff member.
- **Complaint Details & Resolution:** View complaint details, preview evidence, record progress updates, attach resolution proof, and mark complaints as Resolved.
- **Student Feedback:** View rating summaries and student comments on resolved complaints.
- **Staff Profile:** Update staff profile details, avatar, and password.

## Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, CSS
- **Backend & Database:** Supabase, PostgreSQL
- **File Storage:** Supabase Storage
- **Package Manager:** npm

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase (Optional)

Create a Supabase project and open the SQL Editor in your Supabase dashboard.

Run the SQL script:

`supabase/schema.sql`

Copy `.env.local.example` to `.env.local` and configure your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET=campuscare-uploads
```

Make sure to replace the example values with your actual Supabase project credentials.

If Supabase credentials are not configured, the application can run in its built-in Demo Mode with seeded local data.

### 3. Run the Development Server

```bash
npm run dev
```

Open the application in your browser:

`http://localhost:3000`

## Project Structure

```text
CampusCare/
├── public/
├── src/
│   ├── app/
│   │   ├── admin/
│   │   ├── login/
│   │   ├── staff/
│   │   └── student/
│   └── store.tsx
├── supabase/
│   └── schema.sql
├── UI_LoginRegister/
├── .env.example
├── .env.local.example
├── .gitignore
├── package.json
└── README.md
```

## Notes

- Keep `.env.local` private. Never upload actual credentials or secret keys to GitHub.
- `.env.example` and `.env.local.example` contain environment variable templates.
- The application supports Demo Mode when Supabase is not configured.
