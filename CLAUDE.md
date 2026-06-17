# School Management System — Project Resume Guide

## Project Overview
**Stack:** Next.js 16 + TypeScript + Tailwind CSS v4 + Supabase
**Supabase URL:** https://yrrwogmgjsmvgdrwdafj.supabase.co

## Quick Resume — Read These Files (in order)

To resume work without full re-analysis, the AI agent should:

1. **Read `plan.md`** → See phase progress, what's done, what's pending
2. **Read `.env.local`** → Get Supabase credentials
3. **Run `dir /s /b`** → Get current file tree
4. **Read `summary-project.md`** → Get complete project overview

## Current Status (Jun 2026)

### ✅ Completed Phases (0–14)
- **Phase 0:** Project Setup (Next.js + TS + Tailwind + deps)
- **Phase 1:** DB Schema (16 tables created in Supabase)
- **Phase 2:** Auth Setup (Supabase SSR, proxy.ts, email/password auth)
- **Phase 3:** Auth Pages (login, register, setup, callback, useAuth)
- **Phase 4:** Layout & Nav (landing, navbar with role links)
- **Phase 5:** Admin Dashboard (stats, quick actions)
- **Phase 6:** Student Management (list+search, add, edit, deactivate, copy link code)
- **Phase 7:** Teacher Management (cards, add, remove, class assignment)
- **Phase 8:** Admin/User Management (all roles, create user, toggle active, permissions modal)
- **Phase 9:** Fee Management (structures, invoices, student discounts, collect fee)
- **Phase 10:** Fee Reports (paid/unpaid grid, yearly report per student, charts with recharts)
- **Phase 11:** Parent Portal (children list, link via code, fee view with monthly grouping, pay invoice, messages inbox+compose)
- **Phase 12:** Teacher Portal (student list, attendance marking, marks entry with auto-grade, homework CRUD)
- **Phase 13:** Student Portal (results grouped by exam type, timetable grid, homework with filters, link code display)
- **Phase 14:** Settings (school info, logo upload via Supabase Storage, academic year, admin permissions toggle)

### ⬜ Pending
- Phase 1.4–1.6: RLS Policies & PostgreSQL functions
- Phase 15: New Features (PDF, forgot password, dark mode, export)
- Phase 16: Deployment (GitHub, Vercel, domain)

## Key Files Created

### Auth & Core
- `middleware.ts` — Auth middleware (session refresh + route protection)
- `hooks/useAuth.ts` — Auth hook (login, register, setupAdmin, logout)
- `lib/supabase/client.ts` — Browser Supabase client
- `lib/supabase/server.ts` — Server Supabase client
- `lib/utils.ts` — cn() utility

### Auth Pages
- `app/(auth)/login/page.tsx` — Login with email/password
- `app/(auth)/register/page.tsx` — Parent registration
- `app/(auth)/setup/page.tsx` — Super admin setup
- `app/auth/callback/route.ts` — Email verification callback
- `app/api/auth/setup/route.ts` — Admin creation API (service role key)

### Dashboard Pages
- `app/page.tsx` — Landing page (4 portal cards + features)
- `app/(dashboard)/admin/page.tsx` — Admin dashboard
- `app/(dashboard)/teacher/page.tsx` — Teacher dashboard (real stats)
- `app/(dashboard)/student/page.tsx` — Student dashboard (real stats + link code)
- `app/(dashboard)/parent/page.tsx` — Parent dashboard (real stats)

### Admin Management Pages
- `app/(dashboard)/admin/students/page.tsx` — Student CRUD (list, add, edit, deactivate, copy link code)
- `app/(dashboard)/admin/teachers/page.tsx` — Teacher CRUD (cards, add, remove, class assignment)
- `app/(dashboard)/admin/users/page.tsx` — User management (all roles, create, toggle active, super admin toggle)
- `app/(dashboard)/admin/fees/page.tsx` — Fee management (3 tabs: structures, invoices, discounts)
- `app/(dashboard)/admin/reports/fees/page.tsx` — Fee reports (3 tabs: monthly grid, yearly report, charts with recharts)
- `app/(dashboard)/admin/settings/page.tsx` — School settings (info, logo upload, academic year)
- `app/(dashboard)/admin/permissions/page.tsx` — Admin permissions (super admin toggle, 5 sections)

### Parent Portal Pages
- `app/(dashboard)/parent/children/page.tsx` — Children list + link child via code modal
- `app/(dashboard)/parent/fees/page.tsx` — Fee view (monthly grouping, pay invoice)
- `app/(dashboard)/parent/messages/page.tsx` — Messages (inbox with detail pane, compose to admin/teacher)

### Teacher Portal Pages
- `app/(dashboard)/teacher/students/page.tsx` — Student list (assigned class filter)
- `app/(dashboard)/teacher/attendance/page.tsx` — Attendance marking (bulk actions)
- `app/(dashboard)/teacher/marks/page.tsx` — Marks entry (exam type, subject, auto-grade)
- `app/(dashboard)/teacher/homework/page.tsx` — Homework CRUD (cards, add/edit modal)

### Student Portal Pages
- `app/(dashboard)/student/results/page.tsx` — Results (grouped by exam type, expandable)
- `app/(dashboard)/student/timetable/page.tsx` — Timetable (weekly grid, today highlight)
- `app/(dashboard)/student/homework/page.tsx` — Homework (upcoming/past/all filter)

### Components
- `components/ui/navbar.tsx` — Role-based navbar with logout + mobile menu

### Database
- `supabase-schema.sql` — Full schema (16 tables)
- `supabase-trigger-update.sql` — Auto-profile trigger on signup

## DB Schema Notes
- Profiles table uses `name` (not `full_name`), `profile_image` (not `avatar_url`)
- Students table uses `user_id` FK to `profiles(id)` — always use `user_id` for profile operations
- Classes table has `teacher_id` referencing `profiles(id)`
- Students table has `parent_id` UUID (no FK) — stores parent's profile ID
- School settings stored in `school_settings` table (single row)
- Payments table uses `fee_invoices!invoice_id` join syntax

## Build Commands
- `npm run dev` — Start dev server on port 3000
- `npm run build` — Production build (currently 30 static pages)
- `npm run lint` — ESLint

## Notes for AI Agent
- Tailwind v4: use CSS variables instead of `@layer utilities` and `@apply` chaining
- @supabase/ssr: use `createServerClient` with manual cookie handling in proxy.ts (no `updateSession`)
- New student/teacher creation uses `signUp()` (anon key) with retry loop for trigger delay
- Admin user creation uses dedicated API route with service role key
- When joining payments to fee_invoices, use `fee_invoices!invoice_id(column)` (explicit FK)
- Recharts installed for charts (BarChart, PieChart, ResponsiveContainer)
