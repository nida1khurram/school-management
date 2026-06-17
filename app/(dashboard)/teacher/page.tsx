"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Clock,
} from "lucide-react";

const teacherActions = [
  { label: "My Students", icon: Users, href: "/teacher/students", color: "bg-blue-50 text-blue-700" },
  { label: "Attendance", icon: ClipboardCheck, href: "/teacher/attendance", color: "bg-emerald-50 text-emerald-700" },
  { label: "Marks Entry", icon: GraduationCap, href: "/teacher/marks", color: "bg-amber-50 text-amber-700" },
  { label: "Homework", icon: BookOpen, href: "/teacher/homework", color: "bg-purple-50 text-purple-700" },
  { label: "Exam Schedule", icon: Clock, href: "/teacher/exams", color: "bg-indigo-50 text-indigo-700" },
];

export default function TeacherDashboard() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [stats, setStats] = useState({ students: 0, classes: 0, homeworkDue: 0, todayAttendance: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) return;
    const fetchStats = async () => {
      // Classes assigned to teacher
      const { data: myClasses } = await supabase
        .from("classes")
        .select("id")
        .eq("teacher_id", profile.id);
      const classIds = myClasses?.map((c) => c.id) || [];
      const classCount = classIds.length;

      // Total students in those classes
      let studentCount = 0;
      if (classIds.length > 0) {
        const { count } = await supabase
          .from("students")
          .select("*", { count: "exact", head: true })
          .in("class_id", classIds)
          .eq("is_active", true);
        studentCount = count || 0;
      }

      // Homework due (not past due)
      const today = new Date().toISOString().split("T")[0];
      const { count: hwCount } = await supabase
        .from("homework")
        .select("*", { count: "exact", head: true })
        .eq("teacher_id", profile.id)
        .gte("due_date", today);

      // Today's attendance
      const { count: attCount } = await supabase
        .from("attendance")
        .select("*", { count: "exact", head: true })
        .eq("marked_by", profile.id)
        .eq("date", today);

      setStats({ students: studentCount, classes: classCount, homeworkDue: hwCount || 0, todayAttendance: attCount || 0 });
      setLoading(false);
    };
    fetchStats();
  }, [profile?.id]);

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text">Teacher Dashboard</h1>
          <p className="text-sm text-text-muted">
            Welcome back, {profile?.name || "Teacher"}
          </p>
        </div>

        {/* Stats */}
        <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Students", value: stats.students, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "My Classes", value: stats.classes, icon: Clock, color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "Homework Due", value: stats.homeworkDue, icon: BookOpen, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Today's Attendance", value: stats.todayAttendance, icon: ClipboardCheck, color: "text-purple-600", bg: "bg-purple-50" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="card p-5">
                <div className={`mb-3 inline-flex rounded-lg p-2.5 ${stat.bg}`}>
                  <Icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <p className="text-2xl font-bold text-text">
                  {loading ? "..." : typeof stat.value === "number" ? stat.value : stat.value}
                </p>
                <p className="text-sm text-text-muted">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <h2 className="mb-4 text-lg font-semibold text-text">Quick Access</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {teacherActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                href={action.href}
                className="card-hover flex items-center gap-4 p-5"
              >
                <div className={`rounded-lg p-3 ${action.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-text">{action.label}</p>
                  <p className="text-sm text-text-muted">Manage and view</p>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
