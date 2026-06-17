# 🏫 School Management System — Migration Plan

## 📋 Current Status: FastAPI + PostgreSQL → Next.js + Supabase + Vercel

---

## 🔍 Current Project Analysis — Gaps & Issues

### 🚨 Critical Issues (Fix Immediately)

| # | Issue | Location | Details |
|---|-------|----------|---------|
| 1 | ❌ `globals.css` MISSING | `frontend/app/globals.css` | Referenced in `layout.tsx` but file doesn't exist → Build FAILS |
| 2 | ❌ No `.env.example` | Root | `.env` exists but no template for new developers |
| 3 | ❌ Homework has NO Backend | `frontend/app/(dashboard)/teacher/homework/` | Uses `localStorage` only — students can't see homework |
| 4 | ❌ Student Timetable Hardcoded | `frontend/app/(dashboard)/student/timetable/` | Static data, no backend API |
| 5 | ❌ EasyPaisa/Bank Payments Missing | Backend | Frontend shows options but only JazzCash + Cash implemented |
| 6 | ❌ Messages Raw User IDs | `frontend/app/(dashboard)/parent/messages/` | Shows input for raw numeric user ID instead of name selector |

### ⚠️ Moderate Issues

| # | Issue | Details |
|---|-------|---------|
| 7 | ⚠️ No Forgot Password | Login page doesn't have it, no route/API exists |
| 8 | ⚠️ No Student Profile Edit | Student can view profile but not edit it |
| 9 | ⚠️ No Marks Report Card | No PDF generation for report cards |
| 10 | ⚠️ No Attendance Reports | Per-student attendance history not available |
| 11 | ⚠️ `react-hook-form` Unused | Installed but all forms use raw `useState` |
| 12 | ⚠️ `recharts` Unused | Installed but no charts/graphs anywhere |
| 13 | ⚠️ No Teacher-Class Assignment UI | Teachers created but no UI to assign classes |
| 14 | ⚠️ No Exam Schedule Management | No timetable for exams |
| 15 | ⚠️ No Email Notifications | No email on registration, payment, attendance |

### ✅ Working Features (Will Migrate)

- [x] User Registration/Login (4 roles)
- [x] Super Admin Setup (first-time flow)
- [x] Student CRUD + Roll Number Auto-generation
- [x] Parent-Child Linking via Link Codes
- [x] Teacher CRUD
- [x] Admin Management
- [x] Fee Structures (School-wide + Class-specific)
- [x] Student Fee Overrides (Discounts)
- [x] Fee Collection (Invoice + Payment in 1 step)
- [x] JazzCash Payment Gateway
- [x] Cash Payment Recording
- [x] Attendance Marking (Bulk)
- [x] Exam Marks Entry + Auto-grade
- [x] Internal Messaging
- [x] School Settings (Name, Logo, Academic Year)
- [x] Admin Permissions (Super Admin controls)
- [x] Paid/Unpaid Monthly Status Grid
- [x] Yearly Fee Report Per Student
- [x] Role-based Navbar with School Logo

---

## 🎯 New Project: Next.js + Supabase

### Architecture

```
User's Browser
     ↓
Vercel CDN
     ↓
Next.js (Server Components + API Routes)
     ↓
Supabase Client SDK (@supabase/ssr)
     ├── Supabase Auth (Managed auth)
     ├── PostgreSQL Database (with RLS)
     └── Supabase Storage (for logos/images)
```

### Key Changes from Current

| Current (FastAPI) | New (Supabase) |
|-------------------|----------------|
| Custom JWT Auth | Supabase Auth (email/password + OAuth) |
| FastAPI Backend | Supabase SDK direct from Next.js |
| SQLAlchemy ORM | Supabase JS SDK + RLS Policies |
| Pydantic Validation | PostgreSQL Constraints + Zod |
| Python Business Logic | PostgreSQL Functions + Edge Functions |
| httpx for JazzCash | Next.js API Routes + crypto |
| Alembic Migrations | Supabase CLI / SQL Editor |

---

## 📋 Step-by-Step Migration Plan

### Phase 0: Project Setup ✅

- [x] 0.1 Create new project folder: `school-management-supabase`
- [x] 0.2 Initialize Next.js 14 with TypeScript + Tailwind
- [x] 0.3 Install dependencies (`@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`, `clsx`, `tailwind-merge`, `zod`, `date-fns`)
- [x] 0.4 Set up folder structure (copy from current but simplified)
- [x] 0.5 Create `.env.local` with Supabase credentials
- [x] 0.6 Create `globals.css` with Tailwind + custom classes
- [x] 0.7 Test: `npm run dev` works

### Phase 1: Supabase Project & Database ✅

- [x] 1.1 Create Supabase project (https://yrrwogmgjsmvgdrwdafj.supabase.co)
- [x] 1.2 Create database schema SQL (`supabase-schema.sql` - 18 tables)
- [x] 1.3 Create auto-profile trigger (`supabase-trigger-update.sql`)
- [x] 1.4 Enable RLS on all tables *(included in schema.sql)*
- [x] 1.5 Create RLS policies for each role ✅ *(run in Supabase)*
- [ ] 1.6 Create PostgreSQL functions for business logic *(pending)*

### Phase 2: Supabase Auth Setup ✅

- [x] 2.1 Create `lib/supabase/server.ts` — Server client
- [x] 2.2 Create `lib/supabase/client.ts` — Browser client
- [x] 2.3 Create `proxy.ts` — Session refresh + route protection
- [x] 2.4 Enable email/password auth in Supabase dashboard ✅
- [x] 2.5 Test: App loads, landing page, login, setup pages verified ✅

### Phase 3: Auth Pages ✅

- [x] 3.1 Setup page (`app/(auth)/setup/page.tsx`)
- [x] 3.2 Login page (`app/(auth)/login/page.tsx`)
- [x] 3.3 Register page (`app/(auth)/register/page.tsx`)
- [x] 3.4 Auth callback handler (`app/auth/callback/route.ts`)
- [x] 3.5 `useAuth` hook (`hooks/useAuth.ts`)
- [x] 3.6 API route for Super Admin (`app/api/auth/setup/route.ts`)

### Phase 4: Layout & Navigation ✅

- [x] 4.1 Root layout with metadata (`app/layout.tsx`)
- [x] 4.2 Navbar component (role-aware, with logout) (`components/ui/navbar.tsx`)
- [x] 4.3 Landing page (role selection cards + features) (`app/page.tsx`)

### Phase 5: Admin Dashboard ✅

- [x] 5.1 Stats overview (students, teachers, parents, fees)
- [x] 5.2 Quick actions grid (super admin vs regular admin)
- [x] 5.3 Recent activity section

### Phase 6: Student Management ✅

- [x] 6.1 Student list with search/filter (by name, roll number, admission number, class, status)
- [x] 6.2 Add student form (auto-generated link code, class selection, gender, DOB)
- [x] 6.3 Edit student (name, roll number, class, gender, DOB)
- [x] 6.4 Deactivate/Activate student toggle
- [x] 6.5 Copy link code functionality with visual feedback

### Phase 7: Teacher Management ✅

- [x] 7.1 Teacher list with cards (search by name, ID, subject)
- [x] 7.2 Add teacher form (name, email, phone, employee ID, qualification, subject, joining date, salary)
- [x] 7.3 Remove teacher with confirmation
- [x] 7.4 Class assignment via checkbox UI on each card

### Phase 8: Admin/User Management ✅

- [x] 8.1 User list (all roles: admin, teacher, student, parent) with search and role filter
- [x] 8.2 Create user (name, email, phone, role, password)
- [x] 8.3 Toggle active/inactive status per user
- [x] 8.4 Admin permissions modal (toggle sections: users, students, teachers, fees, settings)

### Phase 9: Fee Management ✅

- [x] 9.1 Fee Structures tab:
  - School-wide defaults
  - Class-specific overrides
  - CRUD operations
- [x] 9.2 Student Discounts tab:
  - Per-student custom fees
  - Default vs custom comparison
- [x] 9.3 Collect Fee (invoice + payment in 1 step)
- [x] 9.4 Invoice list with filters
- [x] 9.5 Mark invoice paid
- [x] 9.6 Delete invoice

### Phase 10: Fee Reports ✅

- [x] 10.1 Paid/Unpaid monthly grid (classes × months matrix with paid/unpaid counts)
- [x] 10.2 Yearly fee report per student (search student, summary cards, invoice table)
- [x] 10.3 Fee summary with charts (bar chart for monthly collection, pie chart for fee types)

### Phase 11: Parent Portal ✅

- [x] 11.1 Parent dashboard with real stats (children count, paid/pending fees, unread messages)
- [x] 11.2 Link child via code (modal with code validation + parent_id update)
- [x] 11.3 View children list (cards with roll, DOB, gender, class, copy link code)
- [x] 11.4 Fee view with monthly grouping (expandable monthly accordion, summary cards)
- [x] 11.5 Pay invoice (mark as paid + record payment in 1 step)
- [x] 11.6 Messages (inbox with detail view + compose to admin/teacher)

### Phase 12: Teacher Portal ✅

- [x] 12.1 Teacher dashboard with real stats (students, classes, homework due, today's attendance)
- [x] 12.2 Student list view (filter by assigned class, paginated, search by name)
- [x] 12.3 Attendance marking (bulk with one-click all-present/absent, status badges)
- [x] 12.4 Marks entry (exam type + subject + total marks, auto-grade calculator)
- [x] 12.5 Homework CRUD (create, edit, delete with class/subject/date cards)

### Phase 13: Student Portal ✅

- [x] 13.1 Student dashboard with real stats (attendance %, avg marks, homework pending) + profile card + link code copy
- [x] 13.2 Results view (marks grouped by exam type, expandable, with grade colors)
- [x] 13.3 Timetable (weekly grid with today highlight, periods 1-6, teacher names)
- [x] 13.4 Link code display (copyable on dashboard profile card)
- [x] 13.5 View homework (upcoming/past/all filter, overdue indicators)

### Phase 14: Settings ✅

- [x] 14.1 School information (name, tagline, address, phone, email)
- [x] 14.2 Logo upload (Supabase Storage with bucket check)
- [x] 14.3 Academic year management
- [x] 14.4 Admin permissions (Super Admin only, 5 toggleable sections)

### Phase 15: New Features ✅⬜

- [x] 15.1 Forgot password flow
- [x] 15.2 Student profile editing
- [x] 15.3 Report card PDF generation
- [x] 15.4 Attendance reports per student (with charts)
- [x] 15.5 Exam schedule management
- [x] 15.6 Charts & graphs (fee trends, attendance patterns)
- [x] 15.7 Export data (CSV/Excel)
- [x] 15.8 Dark mode toggle

### Phase 16: Deployment ⬜

- [ ] 16.1 Push to GitHub
- [ ] 16.2 Connect to Vercel
- [ ] 16.3 Set environment variables
- [ ] 16.4 Deploy production
- [ ] 16.5 Custom domain setup
- [ ] 16.6 SSL (auto by Vercel)

---

## ✅ Progress Tracker

```
Phase 0: Project Setup       [ 7/7 ] ✅✅✅✅✅✅✅
Phase 1: Database            [ 5/6 ] ✅✅✅✅✅⬜
Phase 2: Auth Setup          [ 5/5 ] ✅✅✅✅✅
Phase 3: Auth Pages          [ 6/6 ] ✅✅✅✅✅✅
Phase 4: Layout & Nav        [ 3/3 ] ✅✅✅
Phase 5: Admin Dashboard     [ 3/3 ] ✅✅✅
Phase 11: Parent Portal      [ 6/6 ] ✅✅✅✅✅✅
Phase 12: Teacher Portal     [ 5/5 ] ✅✅✅✅✅
Phase 13: Student Portal     [ 5/5 ] ✅✅✅✅✅
Phase 6: Students            [ 5/5 ] ✅✅✅✅✅
Phase 7: Teachers            [ 4/4 ] ✅✅✅✅
Phase 8: Users               [ 4/4 ] ✅✅✅✅
Phase 9: Fee Management      [ 6/6 ] ✅✅✅✅✅✅
Phase 10: Fee Reports        [ 3/3 ] ✅✅✅
Phase 14: Settings           [ 4/4 ] ✅✅✅✅
Phase 15: New Features       [ 8/8 ] ✅✅✅✅✅✅✅✅
Phase 16: Deployment         [ 0/6 ] ⬜⬜⬜⬜⬜⬜
```

> **Note:** Har phase start karne se pehle aap se permission loonga.

---

## 🗑️ Removed Features

- **JazzCash Payment Gateway** — Fully removed (as requested). All payment will be cash-based at school office.

---

## 📁 New Project Structure

```
school-management-supabase/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── setup/page.tsx
│   │   └── callback/route.ts
│   ├── (dashboard)/
│   │   ├── admin/
│   │   │   ├── page.tsx
│   │   │   ├── students/page.tsx
│   │   │   ├── teachers/page.tsx
│   │   │   ├── users/page.tsx
│   │   │   ├── fees/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   ├── permissions/page.tsx
│   │   │   └── reports/
│   │   │       ├── attendance/page.tsx
│   │   │       └── fees/page.tsx
│   │   ├── teacher/
│   │   │   ├── page.tsx
│   │   │   ├── students/page.tsx
│   │   │   ├── attendance/page.tsx
│   │   │   ├── marks/page.tsx
│   │   │   └── homework/page.tsx
│   │   ├── parent/
│   │   │   ├── page.tsx
│   │   │   ├── children/page.tsx
│   │   │   ├── fees/page.tsx
│   │   │   └── messages/page.tsx
│   │   └── student/
│   │       ├── page.tsx
│   │       ├── results/page.tsx
│   │       ├── timetable/page.tsx
│   │       └── homework/page.tsx
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── ui/navbar.tsx
│   ├── admin/stats-card.tsx
│   ├── teacher/attendance-form.tsx
│   └── parent/payment-form.tsx
├── lib/
│   ├── supabase/
│   │   ├── server.ts
│   │   ├── client.ts
│   │   └── middleware.ts
│   ├── utils.ts
│   └── api.ts          # Supabase helper functions
├── hooks/
│   ├── useUser.ts
│   └── useAcademicYear.ts
├── middleware.ts
├── .env.local
├── tailwind.config.ts
├── tsconfig.json
├── next.config.js
└── package.json
```

---

> **Last Updated:** June 2026
