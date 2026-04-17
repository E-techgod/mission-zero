# Mission Zero

Mission Zero is a student productivity app built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Framer Motion**, and **Supabase**.

The core rule is simple: an assignment is only truly complete when proof is uploaded.

## Stack

- Next.js 15 App Router
- React 19 + TypeScript
- Tailwind CSS
- shadcn/ui primitives
- Framer Motion micro-interactions
- Supabase Auth, Postgres, and Storage
- Server Actions + Route Handlers

## Features

- Email/password authentication with Supabase
- Protected dashboard using middleware
- Create assignments with course, priority, and due date
- Track pending, overdue, and proof-backed work
- Upload files to Supabase Storage as completion proof
- Server-side reads and mutations for production-friendly data flow

## Project Structure

```txt
app/
  (auth)/login/page.tsx
  (app)/dashboard/page.tsx
  api/upload/route.ts
  globals.css
  layout.tsx
  page.tsx
actions/
  assignments/
components/
  layout/
  assignments/
  ui/
lib/
  supabase/
  validations/
supabase/
  migrations/
```

## 1. Create a Supabase project

Add these environment variables to `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted as a fallback alias.

## 2. Run the SQL migrations

The current app expects the newer `assignments`, `uploads`, `streak_tracking`, and `daily_zero_mode` schema.

For a fresh database, run all files in `supabase/migrations/` in filename order.

If your database already ran only `supabase/migrations/20260416_init.sql` and you now see errors like `Could not find the table 'public.assignments' in the schema cache`, run:

- `supabase/migrations/20260416_001_assignments.sql`
- `supabase/migrations/20260416_002_uploads.sql`
- `supabase/migrations/20260416_003_streak_tracking.sql`
- `supabase/migrations/20260416_004_dashboard_view.sql`
- `supabase/migrations/20260416_005_assignment_storage_policy_update.sql`

Or run the compatibility repair migration:

- `supabase/migrations/20260416_006_legacy_tasks_upgrade.sql`

That repair migration is idempotent and will create the missing current tables plus backfill legacy `tasks` rows into `assignments` where possible.

## 3. Install and run

```bash
npm install
npm run dev
```

## 4. Add shadcn components later

This scaffold already includes lightweight local UI primitives compatible with shadcn conventions.
If you want the full shadcn CLI flow:

```bash
npx shadcn@latest init
```

Then generate additional components you want.

## Recommended production additions

- Add OAuth providers in Supabase
- Add database-generated task categories and tags
- Add optimistic updates and drag-and-drop ordering
- Add rate limiting for uploads
- Add observability with Sentry or OpenTelemetry
- Add CI checks for lint, typecheck, and build
- Deploy on Vercel with Supabase project secrets configured

## Notes

- The app intentionally treats proof upload as the strongest completion signal.
- Assignment status is derived around proof-backed completion, overdue work, and streak tracking.
- The old `tasks` schema is legacy-only and should not be used for new setups.
