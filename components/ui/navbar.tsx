"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import {
  LogOut,
  Menu,
  X,
  School,
  Moon,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useDarkMode } from "@/hooks/useDarkMode";

const roleLinks: Record<string, { label: string; href: string }[]> = {
  admin: [
    { label: "Dashboard", href: "/admin" },
    { label: "Students", href: "/admin/students" },
    { label: "Teachers", href: "/admin/teachers" },
    { label: "Fees", href: "/admin/fees" },
    { label: "Exams", href: "/admin/exams" },
    { label: "Settings", href: "/admin/settings" },
  ],
  teacher: [
    { label: "Dashboard", href: "/teacher" },
    { label: "Students", href: "/teacher/students" },
    { label: "Attendance", href: "/teacher/attendance" },
    { label: "Marks", href: "/teacher/marks" },
    { label: "Homework", href: "/teacher/homework" },
    { label: "Exams", href: "/teacher/exams" },
  ],
  student: [
    { label: "Dashboard", href: "/student" },
    { label: "Results", href: "/student/results" },
    { label: "Timetable", href: "/student/timetable" },
    { label: "Homework", href: "/student/homework" },
    { label: "Profile", href: "/student/profile" },
  ],
  parent: [
    { label: "Dashboard", href: "/parent" },
    { label: "Children", href: "/parent/children" },
    { label: "Fees", href: "/parent/fees" },
    { label: "Messages", href: "/parent/messages" },
  ],
};

export default function Navbar() {
  const { profile, logout } = useAuth();
  const { dark, toggleDarkMode } = useDarkMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const role = profile?.role || "admin";
  const links = roleLinks[role] || [];

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-surface shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <School className="h-7 w-7 text-primary" />
          <span className="text-lg font-bold text-text">SchoolMS</span>
        </div>

        {/* Desktop nav */}
        <div className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {profile && (
            <span className="hidden text-sm text-text-muted sm:block">
              {profile.name}
            </span>
          )}
          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="rounded-lg p-2 text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
            title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle dark mode"
          >
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            onClick={logout}
            className="btn-secondary hidden md:inline-flex"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-text-muted hover:bg-surface-muted md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 pb-4 md:hidden">
          <div className="flex flex-col gap-1 pt-3">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
              >
                {link.label}
              </Link>
            ))}
            <button
              onClick={logout}
              className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
