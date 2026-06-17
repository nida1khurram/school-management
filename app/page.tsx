import Link from "next/link";
import {
  Shield,
  GraduationCap,
  Users,
  HeartHandshake,
  School,
  BookOpen,
  BarChart3,
  Bell,
} from "lucide-react";

const portals = [
  {
    title: "Admin",
    description: "Manage students, teachers, fees, and settings",
    icon: Shield,
    href: "/admin",
    color: "bg-blue-50 text-blue-700",
  },
  {
    title: "Teacher",
    description: "Mark attendance, enter marks, assign homework",
    icon: Users,
    href: "/teacher",
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "Student",
    description: "View results, timetable, and homework",
    icon: GraduationCap,
    href: "/student",
    color: "bg-amber-50 text-amber-700",
  },
  {
    title: "Parent",
    description: "Track fees, view children progress, messages",
    icon: HeartHandshake,
    href: "/parent",
    color: "bg-purple-50 text-purple-700",
  },
];

const features = [
  {
    icon: BookOpen,
    title: "Fee Management",
    description: "Set fee structures, collect payments, generate reports",
  },
  {
    icon: BarChart3,
    title: "Reports & Analytics",
    description: "Track fee collection, attendance patterns, and grades",
  },
  {
    icon: Users,
    title: "Student Management",
    description: "Manage enrollments, roll numbers, and parent linking",
  },
  {
    icon: GraduationCap,
    title: "Academic Tracking",
    description: "Enter marks, auto-grade, and generate report cards",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Send updates to parents about fees and events",
  },
  {
    icon: School,
    title: "School Settings",
    description: "Configure school info, academic year, and permissions",
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="flex flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-lg">
          <School className="h-8 w-8 text-white" />
        </div>
        <h1 className="mb-4 text-4xl font-bold tracking-tight text-text sm:text-5xl">
          School Management System
        </h1>
        <p className="mb-8 max-w-lg text-lg text-text-muted">
          A comprehensive platform for managing school fees, attendance, marks,
          and communication between all stakeholders.
        </p>
        <div className="flex gap-4">
          <Link href="/login" className="btn-primary px-6 py-3 text-base">
            Sign In
          </Link>
          <Link href="/register" className="btn-secondary px-6 py-3 text-base">
            Register
          </Link>
        </div>
      </section>

      {/* Portal Cards */}
      <section className="px-4 pb-16">
        <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <Link
                key={portal.title}
                href={portal.href}
                className="card-hover group p-6"
              >
                <div
                  className={`mb-4 inline-flex rounded-xl p-3 ${portal.color}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mb-1 font-semibold text-text group-hover:text-primary">
                  {portal.title}
                </h3>
                <p className="text-sm text-text-muted">{portal.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-t border-border bg-surface px-4 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-center text-2xl font-bold text-text">
            Everything You Need
          </h2>
          <p className="mb-10 text-center text-text-muted">
            Powerful features to run your school efficiently
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card-hover p-6">
                  <div className="mb-3 inline-flex rounded-lg bg-primary-light p-2.5">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="mb-1 font-semibold text-text">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-text-muted">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-4 py-6 text-center text-sm text-text-muted">
        &copy; {new Date().getFullYear()} School Management System. All rights
        reserved.
      </footer>
    </div>
  );
}
