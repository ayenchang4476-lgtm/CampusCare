# CampusCare --- Project Context & Handover

> **Purpose:** This document is the handover context for continuing
> CampusCare in a new Antigravity account/session. Read this before
> making changes. It records verified project facts, previous audit
> findings, current progress, constraints, and the next task.
>
> **Last updated:** 4 December 2026\
> **Project directory:** `D:\CampusCare`

------------------------------------------------------------------------

## 1. Project goal and working rules

CampusCare is a campus complaint-management application. The current
task is to integrate the existing Next.js application with the existing
Supabase project, beginning with Authentication.

### Non-negotiable working rules

1.  **Preserve the existing application and UI.** Do not recreate the
    project, redesign the portals, or replace existing screens without
    approval.
2.  **Use the existing stack and architecture:** Next.js App Router,
    React, TypeScript/JavaScript, CSS, and Supabase.
3.  Do not introduce Laravel, PHP, Blade, or another frontend/backend
    architecture into the active application.
4.  Do not build standalone HTML pages or a separate HTML-based
    application. Application UI belongs in the existing Next.js app and
    React components. Existing legacy HTML/prototype material must be
    reviewed and migrated only if useful; do not delete it without
    checking and approval.
5.  Work in small, explicit phases. Complete Phase 1 Authentication
    first. **Do not start Phase 2 complaint CRUD until the user
    approves.**
6.  Do not repeat completed audits or database inspections unless a
    concrete issue requires it. Use this document and the existing
    project files as context.
7.  Do not modify Supabase tables, columns, RLS policies, triggers, or
    functions unless the user explicitly approves a specific database
    change.
8.  Never grant anonymous access just to make a query work.
9.  Never put a Supabase `service_role` key in browser/client code. Use
    only the existing public URL and anon/publishable key in the client.
10. Never ask the user to paste secret keys, passwords, or the contents
    of `.env.local`.
11. Do not silently fall back to Demo Mode, fake accounts,
    localStorage-based authentication, or fake role switching.
12. Do not hide TypeScript errors by excluding application folders from
    `tsconfig.json`. Fix the actual errors or propose a
    migration/cleanup plan.
13. Before editing/deleting a significant file, explain the change and
    request approval through the normal permission workflow. For
    terminal commands, distinguish read-only inspection from commands
    that modify files or database state.
14. Report changed files, checks, test results, and remaining blockers
    at the end of each phase.

------------------------------------------------------------------------

## 2. Technology stack and project architecture

Verified from the prior project audit:

-   Next.js `15.3.3` (App Router)
-   React `19.1.0`
-   TypeScript
-   JavaScript where already appropriate
-   CSS (existing styles/theme)
-   Supabase Cloud
-   `@supabase/supabase-js`
-   `@supabase/ssr`

The project uses client-rendered portal pages and a shared
provider/store.

### Existing project structure (from audit)

``` text
D:\CampusCare\
├── .env.local
├── .env.example / .env.local.example
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
├── index.html                    # legacy/static Admin Portal prototype; inspect before migrating/deleting
├── public/
│   └── images/
│       └── sample_evidence.svg
├── supabase/
│   └── schema.sql                # OUTDATED; DO NOT EXECUTE
├── src/
│   ├── store.tsx                 # shared client store/provider; previously monolithic
│   ├── lib/
│   │   └── supabase/
│   │       ├── client.ts
│   │       └── server.ts         # created during connection setup
│   └── app/
│       ├── layout.tsx
│       ├── globals.css
│       ├── login/page.tsx
│       ├── student/page.tsx
│       ├── staff/page.tsx
│       └── admin/page.tsx
└── UI_LoginRegister/             # unintegrated auth UI template; previously had TS alias errors
```

Notes: - `next.config.ts` originally redirected `/` to `/student`.
During the current Phase 1 work, Antigravity proposed changing this to
`/login`; this change was accepted. - `index.html` is legacy/static
prototype material, not the desired application architecture. Do not use
it as a separate active application. Review whether any useful UI must
be migrated into Next.js/TSX. - `UI_LoginRegister/` is an unintegrated
UI template. It must not be excluded from TypeScript checks merely to
hide errors. The current `tsconfig.json` edit removed `UI_LoginRegister`
from the `exclude` list, restoring it to checks. That edit was accepted.
Resolve any real TypeScript errors or later propose migrating useful
components into the app. - `_legacy-laravel` is legacy material only;
CampusCare does **not** use Laravel. It was kept excluded from
TypeScript checks. Do not integrate Laravel/PHP code. - Keep one active
Next.js application. Do not create a second frontend or standalone HTML
app.

------------------------------------------------------------------------

## 3. Supabase project --- verified facts

**Project reference:** `pxrbvippnyegytuyroyf`\
**Project URL:** `https://pxrbvippnyegytuyroyf.supabase.co`\
**Storage bucket:** `complaint-evidence` (private)

Environment variables are already configured in `.env.local`: -
`NEXT_PUBLIC_SUPABASE_URL` - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or
existing public publishable/anon variable as configured) -
`NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET` (optional; default is
`complaint-evidence`)

Do not print or request the values of `.env.local`.

### Database tables

There are 8 tables with RLS enabled:

-   `roles`
-   `profiles`
-   `complaints`
-   `evidences`
-   `feedback`
-   `complaint_categories`
-   `complaint_locations`
-   `complaint_updates`

Approximate counts from prior audit (may have changed since then): -
roles: 3 - profiles: 4 - complaints: 1 - evidences: 1 - feedback: 1 -
complaint_updates: 0 - complaint_locations: 15 - complaint_categories: 7

### Role rows --- exact verified result

Query B returned:

    id role_name
  ---- -----------
     1 `student`
     2 `staff`
     3 `admin`

Do not assume role IDs from code; these are the verified current values.
Prefer resolving role from the authenticated profile and `roles` table,
rather than hardcoding role IDs for authorization.

### `profiles`

Known columns: - `id` UUID, FK to `auth.users.id` - `full_name` -
`role_id` - `created_at`

`profiles.id` is the authenticated user's UUID. Do not use legacy
numeric user IDs.

RLS policies verified from SQL Editor:

  -----------------------------------------------------------------------------------------------
  Table          Policy          Command        Role            Condition
  -------------- --------------- -------------- --------------- ---------------------------------
  profiles       Admins can view SELECT         authenticated   `current_user_role() = 'Admin'`
                 all profiles                                   

  profiles       Users can view  SELECT         authenticated   `id = auth.uid()`
                 own profile                                    

  roles          Authenticated   SELECT         authenticated   `true`
                 users can view                                 
                 roles                                          
  -----------------------------------------------------------------------------------------------

There are no client-side `INSERT` or `UPDATE` policies on `profiles`.
Account creation relies on the existing server-side Auth trigger.
Profile edits, if implemented later, should use the existing approved
RPC rather than adding direct profile updates.

### Auth functions and trigger --- exact verified results

Query A returned the following definitions.

`public.current_user_role()`:

``` sql
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT INITCAP(r.role_name)
    FROM public.profiles AS p
    JOIN public.roles AS r ON r.id = p.role_id
    WHERE p.id = (SELECT auth.uid())
    LIMIT 1;
$function$
```

`public.handle_new_user()`:

``` sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    default_role_id bigint;
BEGIN
    SELECT id
    INTO default_role_id
    FROM public.roles
    WHERE LOWER(TRIM(role_name)) = 'student'
    LIMIT 1;

    IF default_role_id IS NULL THEN
        RAISE EXCEPTION 'Student role not found';
    END IF;

    INSERT INTO public.profiles (id, full_name, role_id)
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data ->> 'full_name',
            split_part(NEW.email, '@', 1)
        ),
        default_role_id
    );

    RETURN NEW;
END;
$function$
```

Trigger:

``` sql
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION handle_new_user();
```

Implications: - Public registration creates an Auth user, then this
trigger automatically inserts a Student profile. - The exact metadata
key is **`full_name`**. - If missing, the trigger uses the email
prefix. - Do **not** manually insert into `profiles` after `signUp()`. -
Do **not** let public registration choose a role. - Staff/Admin accounts
must be provisioned/assigned through an authorized administrative
process, not public sign-up. - `current_user_role()` returns title-case
values (`Student`, `Staff`, `Admin`), while `roles.role_name` stores
lowercase values.

### Auth email confirmation

Previous Supabase Auth settings inspection showed: -
`mailer_autoconfirm = false` - Email confirmation is enabled. - Do not
assume a session is created immediately after sign-up. Explain/handle
the email confirmation step and show appropriate UI feedback.

------------------------------------------------------------------------

## 4. Existing Supabase client setup

During connection setup, these files were created:

### `src/lib/supabase/client.ts`

Uploaded and inspected; contents:

``` ts
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "complaint-evidence";

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes("your-project-id") &&
  !supabaseAnonKey.includes("your-anon-public-key");

export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

export const supabase: SupabaseClient | null = createSupabaseBrowserClient();
```

This uses a public browser key only. No service role key is used.

### `src/lib/supabase/server.ts`

A server-side Supabase client was also created using
`createServerClient` and Next.js 15 async `cookies()`. Reuse it where
appropriate; inspect the actual file before editing.

Earlier connection test: - `auth.getSession()` initialized without a
session. - `onAuthStateChange()` subscription worked. -
`/auth/v1/settings` returned HTTP 200. - An unauthenticated query to
`roles` returned 401 / permission denied. This is expected because the
`roles` table is restricted to `authenticated`; do not add anon access.

------------------------------------------------------------------------

## 5. Prior code audit --- important legacy mismatches

The previous audit identified these issues in `src/store.tsx` and portal
pages. Some may already have been fixed by the current Antigravity work;
inspect current code before acting.

### Legacy schema mismatches

Old frontend code referenced singular/legacy tables: - `user` -
`complaint` - `evidence`

Actual Supabase tables are plural: - `profiles` - `complaints` -
`evidences` - `roles`

Old frontend used camelCase and numeric IDs. Actual schema uses
snake_case and UUID user IDs.

Do not blindly rename fields without mapping the existing UI features to
the real schema.

### Old authentication/demo behavior

Previously identified: - Plaintext password handling. - Demo
users/accounts and localStorage-based user/session. - `login()` only
checked in-memory state. - `loginQuickRole()` / `switchAccount()` only
changed localStorage. - `submitComplaintAsAdmin()` saved only to
localStorage. - `refreshData()` queried legacy tables before
authentication and fell back to Demo Mode. - Portal pages had hardcoded
IDs, simulated statuses, demo credentials, account switching, and
test-status simulation. - No real Supabase Auth flow had been
implemented at the time of the audit.

These must be removed/replaced as part of the relevant phase, not
retained as hidden fallback behavior.

### Role and portal access

Old portal behavior had gaps: - `/admin` had no role guard. - `/staff`
could fall back to the first staff account for a non-staff user. -
`/student` checked only `currentUser` and included account
switching/test-status simulation.

Real role-based protection is required. Frontend conditional rendering
alone is not sufficient; server/middleware checks are also needed.

### Existing UI fields vs database

The old UI references fields that do not directly exist as columns in
`profiles` or `complaints`, including: - `studentNim` - `faculty` -
`studyProgram` - `staffTitle` - `department` - `complaintCategory` -
`complaintLocation` - `staffProgressNote` - `resolvedDate` -
`evidenceType`

Some features map to separate tables or existing RPCs. Do not delete
those features blindly: - Categories and locations should use
`complaint_categories` and `complaint_locations`. - Progress
notes/status history should use `complaint_updates`. - Profile fields
may need the existing `update_my_profile(...)` RPC if the app later
supports them. - `evidenceType` is not a DB column; inspect UI and avoid
inventing a DB field.

### Evidence/storage notes for a later phase

Bucket `complaint-evidence` is private. - Maximum file size: 10 MB. -
Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`,
`application/pdf`. - Path convention:
`<user UUID>/<complaint ID>/<filename>`. - Store the relative storage
path in `evidences.file_path`. - Use `createSignedUrl()` to display
private files; do not use `getPublicUrl()`. - `evidences.uploaded_by` is
the current authenticated user's UUID. - Do not silently fall back to
base64, dummy evidence, or fake URLs if upload fails. - Do not create
dummy evidence if no file was selected. - UI currently rendered evidence
as `<img>`; PDFs need a suitable link/object/iframe display in a later
evidence phase. - Storage policies are scoped by authenticated identity
and RLS. No anon Storage policies. - Do not attempt to add broad anon
access or loosen policies.

### Complaint status values

Actual allowed values: - `pending` - `in_progress` - `resolved` -
`rejected`

Legacy UI labels may include `Pending`, `Verified`, `In Progress`,
`Resolved`. Map labels to valid database values. `Verified` is not a
valid database status.

### Feedback

`feedback.complaint_id` is unique. Student insert is allowed for their
own resolved complaint. Do not assume update/upsert is permitted; check
the actual policy before implementing edits.

------------------------------------------------------------------------

## 6. Existing database functions/RPCs

Known existing functions: - `current_user_role()` -
`handle_new_user()` -
`assign_complaint(p_complaint_id bigint, p_staff_id uuid)` -
`update_my_profile(p_full_name, p_student_nim, p_faculty, p_study_program, p_staff_title, p_department)` -
`campuscare_log_complaint_status()`

The `campuscare_complaint_status_history` BEFORE UPDATE OF
`complaint_status` trigger logs status changes into `complaint_updates`
and updates `resolved_at`.

The known security-definer functions use an empty `search_path`. The
previous audit noted that Security Advisor flagged some SECURITY DEFINER
RPC functions as executable by authenticated users. In a future database
security review, verify that `assign_complaint()` explicitly enforces
Admin role. Do not assume it is safe without inspecting its body. Do not
change it as part of Phase 1.

------------------------------------------------------------------------

## 7. Current work status --- Phase 1 Authentication

### What has been done before Phase 1

-   Supabase project/client configuration exists.
-   Browser client file and server client file were created.
-   Environment variables are already configured.
-   Connection was tested successfully at a basic Auth endpoint level.
-   Project and database audits were previously completed.
-   Query A, Query B, and RLS policies were retrieved and verified. Do
    not ask the user to rerun them.

### Antigravity Phase 1 work in progress

The user switched Antigravity account/session due to usage limit.
Continue from the actual project files and Git status. The following
edits were presented and accepted/approved during the previous session:

1.  `src/lib/auth/roles.ts` --- helper for role names and portal paths.
    The visible code was:

``` ts
export type UserRoleName = "student" | "staff" | "admin";

export const ROLE_PORTAL_PATHS: Record<UserRoleName, string> = {
  student: "/student",
  staff: "/staff",
  admin: "/admin",
};

export function normalizeRoleName(
  roleName?: string | null,
  roleId?: number | null
): UserRoleName | null {
  const normalized = roleName?.trim().toLowerCase();
  if (
    normalized === "student" ||
    normalized === "staff" ||
    normalized === "admin"
  ) {
    return normalized;
  }
  // Remaining fallback logic was not fully captured in the prior transcript.
}
```

The visible mapping matches verified database roles. Inspect the actual
full file before changing it.

2.  `src/middleware.ts` --- the full proposed code was reviewed. It:
    -   Uses `createServerClient` from `@supabase/ssr`.
    -   Reads the public URL and anon key from
        `src/lib/supabase/client.ts`.
    -   Calls `supabase.auth.getUser()`.
    -   Fetches `profiles` by `user.id`.
    -   Fetches role by `profile.role_id`.
    -   Normalizes role and redirects to `/student`, `/staff`, or
        `/admin`.
    -   Redirects unauthenticated users away from protected paths to
        `/login`.
    -   Protects `/student`, `/staff`, and `/admin` prefixes.
    -   Matcher:

``` ts
export const config = {
  matcher: ["/", "/login", "/student/:path*", "/staff/:path*", "/admin/:path*"],
};
```

The code was reviewed and judged generally sound.
`src/lib/supabase/client.ts` was inspected and was compatible with the
imports. Middleware creation was approved. **However, verify whether
Antigravity actually wrote the file to disk; a permission approval is
not proof of a successful write.**

3.  `next.config.ts` --- redirect from `/` was changed from `/student`
    to `/login`; the change was accepted.

4.  `tsconfig.json` --- `UI_LoginRegister` was removed from `exclude`,
    so TypeScript checks it again. The change was accepted.
    `_legacy-laravel` remains excluded as legacy material. Do not add
    `UI_LoginRegister` back to `exclude` to hide errors.

### Important: the work is NOT confirmed complete

At the point of account switch: - Antigravity was still in the middle of
Phase 1. - It had started creating helper/middleware files and adjusting
configuration. - No confirmed implementation of real sign-in, Student
sign-up, session persistence, sign-out, profile loading, or portal
guards in the React pages had been reported yet. - No final TypeScript
check or test report had been produced. - Do not claim Phase 1 is
complete. - Do not proceed to complaint CRUD.

### Next actions in the new Antigravity session

1.  Open the existing `D:\CampusCare` folder. Do not create a new
    project.
2.  Ask Antigravity to read this `PROJECT_CONTEXT.md` and inspect the
    actual current working tree/Git status. Do not repeat the full
    previous database audit.
3.  Ask it to continue Phase 1 from the current files and only inspect
    relevant code.
4.  Confirm whether `src/lib/auth/roles.ts`, `src/middleware.ts`,
    `next.config.ts`, and `tsconfig.json` actually contain the approved
    edits.
5.  Continue implementing:
    -   `supabase.auth.signInWithPassword()`
    -   `supabase.auth.signUp()` with exact metadata
        `{ full_name: fullName }`
    -   Session initialization with `getSession()` and
        `onAuthStateChange()`
    -   `supabase.auth.signOut()`
    -   Fetch authenticated profile and role
    -   Redirect Student → `/student`, Staff → `/staff`, Admin →
        `/admin`
    -   Role-based portal protection
    -   Email confirmation UX (email confirmation is enabled)
6.  Do not manually insert profiles; trigger does this.
7.  Do not add schema/RLS changes.
8.  Do not implement complaint CRUD yet.
9.  Run `npx tsc --noEmit` and report any remaining errors. Do not hide
    errors by excluding folders.
10. Ask the user to test login/registration with appropriate accounts.
    Avoid creating test Admin/Staff accounts via public sign-up.

------------------------------------------------------------------------

## 8. Suggested prompt for the new Antigravity account

After placing this file in `D:\CampusCare`, send this prompt:

``` text
Read PROJECT_CONTEXT.md completely before making changes.

We are continuing the existing CampusCare project in D:\CampusCare. Do not create a new project and do not repeat the completed Supabase database audit.

First inspect the current working tree and relevant files to determine which previously approved Phase 1 changes actually exist. In particular, check:
- src/lib/auth/roles.ts
- src/middleware.ts
- next.config.ts
- tsconfig.json
- src/lib/supabase/client.ts
- src/lib/supabase/server.ts
- src/store.tsx
- src/app/login/page.tsx
- the existing Student, Staff, and Admin portal pages

Continue Phase 1 Authentication only, based on PROJECT_CONTEXT.md and the existing code. Preserve the current UI. Do not modify the Supabase schema, RLS, triggers, or functions. Do not use Demo Mode, fake accounts, localStorage authentication, or service_role keys. Public sign-up must send exactly the full_name metadata expected by the existing handle_new_user() trigger and must not manually insert into profiles.

Implement real login, Student registration, session persistence, logout, profile/role loading, role-based redirects, and portal protection. Handle email confirmation because it is enabled.

Do not implement complaint CRUD or redesign/restructure the application in this phase. Do not exclude UI_LoginRegister from TypeScript checks just to hide errors. Report changed files, test results, and blockers. Stop after Phase 1 and wait for approval.
```

------------------------------------------------------------------------

## 9. Testing checklist for Phase 1

Once implementation is reported complete, test:

-   [ ] Login with a valid Student account → `/student`
-   [ ] Login with a valid Staff account → `/staff`
-   [ ] Login with a valid Admin account → `/admin`
-   [ ] Invalid password displays a useful error
-   [ ] Public Student registration sends `full_name`
-   [ ] Trigger creates profile automatically
-   [ ] Registration explains email confirmation and does not assume an
    active session
-   [ ] Refreshing a portal preserves the authenticated session
-   [ ] Logout clears the Supabase session
-   [ ] Unauthenticated access to any protected portal redirects to
    `/login`
-   [ ] Student cannot access `/staff` or `/admin`
-   [ ] Staff cannot access `/student` or `/admin`
-   [ ] Admin cannot access Student/Staff portals unless product
    requirements explicitly say otherwise
-   [ ] No demo account switcher or fake login remains active
-   [ ] `npx tsc --noEmit` passes, or all remaining errors are clearly
    reported
-   [ ] Existing UI layout and styling remain intact

------------------------------------------------------------------------

## 10. Scope after Phase 1

Only after the user approves Phase 1 should the project move to Phase 2
(complaint workflow/CRUD).

Potential later phases, in sensible order: 1. Complaint creation and
category/location selection. 2. Private evidence upload and signed URL
display. 3. Staff assignment and complaint status workflow. 4. Complaint
updates/progress notes. 5. Student feedback. 6. Admin
dashboards/reports/export. 7. Legacy HTML/template cleanup and broader
architecture cleanup, after checking what is still needed.

Do not start these now. Finish and test Authentication first.
