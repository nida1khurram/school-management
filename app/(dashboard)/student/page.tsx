"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Calendar,
  BookOpen,
  Award,
  TrendingUp,
  Clock,
  ClipboardCheck,
  Copy,
  Check,
  User,
  Hash,
} from "lucide-react";

const studentActions = [
  { label: "My Results", icon: Award, href: "/student/results", color: "bg-blue-50 text-blue-700" },
  { label: "Timetable", icon: Calendar, href: "/student/timetable", color: "bg-emerald-50 text-emerald-700" },
  { label: "Homework", icon: BookOpen, href: "/student/homework", color: "bg-amber-50 text-amber-700" },
  { label: "Edit Profile", icon: User, href: "/student/profile", color: "bg-purple-50 text-purple-700" },
  { label: "Attendance Report", icon: ClipboardCheck, href: "/student/attendance-report", color: "bg-rose-50 text-rose-700" },
  { label: "Exam Schedule", icon: Calendar, href: "/student/exams", color: "bg-indigo-50 text-indigo-700" },
];

export default function StudentDashboard() {
  const supabase = createClient();
  const { profile, user } = useAuth();
  const [studentInfo, setStudentInfo] = useState<{
    id: string;
    roll_number: string | null;
    link_code: string | null;
    class_id: string | null;
    classes: { name: string; grade: string; section: string } | null;
  } | null>(null);
  const [stats, setStats] = useState({ attendance: 0, avgMarks: 0, homeworkPending: 0, classesToday: 0 });
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const fetchData = async () => {
      // Get student info with class
      const { data: student } = await supabase
        .from("students")
        .select("id, roll_number, link_code, class_id, classes(name, grade, section)")
        .eq("user_id", user.id)
        .maybeSingle();
      if (student) {
        setStudentInfo(student as any);

        // Attendance stats
        const { data: attendance } = await supabase
          .from("attendance")
          .select("status")
          .eq("student_id", student.id);
        const totalAtt = attendance?.length || 0;
        const presentAtt = attendance?.filter((a) => a.status === "present").length || 0;
        const attPct = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 0;

        // Average marks
        const { data: marks } = await supabase
          .from("marks")
          .select("obtained_marks, total_marks")
          .eq("student_id", student.id);
        const totalMarks = marks?.reduce((s, m) => s + m.total_marks, 0) || 0;
        const obtainedMarks = marks?.reduce((s, m) => s + m.obtained_marks, 0) || 0;
        const avgMarks = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;

        // Homework pending (upcoming due dates)
        if (student.class_id) {
          const today = new Date().toISOString().split("T")[0];
          const { count: hwCount } = await supabase
            .from("homework")
            .select("*", { count: "exact", head: true })
            .eq("class_id", student.class_id)
            .gte("due_date", today);
          setStats({ attendance: attPct, avgMarks, homeworkPending: hwCount || 0, classesToday: 0 });
        } else {
          setStats({ attendance: attPct, avgMarks, homeworkPending: 0, classesToday: 0 });
        }
      }
      setLoading(false);
    };
    fetchData();
  }, [user?.id]);

  const copyLinkCode = async () => {
    if (studentInfo?.link_code) {
      await navigator.clipboard.writeText(studentInfo.link_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text">Student Dashboard</h1>
          <p className="text-sm text-text-muted">
            Welcome back, {profile?.name || "Student"}
          </p>
        </div>

        {/* Student Profile Card */}
        <div className="card mb-6 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <User className="h-7 w-7 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-text">{profile?.name}</h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-muted">
                  {studentInfo?.roll_number && (
                    <span className="flex items-center gap-1">
                      <Hash className="h-3.5 w-3.5" /> Roll: {studentInfo.roll_number}
                    </span>
                  )}
                  {studentInfo?.classes && (
                    <span className="flex items-center gap-1">
                      <GraduationCap className="h-3.5 w-3.5" /> Class: {studentInfo.classes.name}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {studentInfo?.link_code && (
              <button
                onClick={copyLinkCode}
                className="flex items-center gap-2 rounded-lg border border-dashed border-primary/40 px-4 py-2.5 text-sm transition-colors hover:border-primary hover:bg-primary/5"
              >
                {copied ? (
                  <><Check className="h-4 w-4 text-emerald-500" /> Copied!</>
                ) : (
                  <><Copy className="h-4 w-4 text-primary" /> Link Code: <span className="font-mono font-bold text-primary">{studentInfo.link_code}</span></>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Attendance", value: loading ? "..." : `${stats.attendance}%`, icon: ClipboardCheck, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Average Marks", value: loading ? "..." : `${stats.avgMarks}%`, icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "Homework Pending", value: loading ? "..." : stats.homeworkPending, icon: BookOpen, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Subjects", value: loading ? "..." : "—", icon: Clock, color: "text-purple-600", bg: "bg-purple-50" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="card p-5">
                <div className={`mb-3 inline-flex rounded-lg p-2.5 ${stat.bg}`}>
                  <Icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <p className="text-2xl font-bold text-text">{stat.value}</p>
                <p className="text-sm text-text-muted">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {/* Quick Access */}
        <h2 className="mb-4 text-lg font-semibold text-text">Quick Access</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {studentActions.map((action) => {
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
                  <p className="text-sm text-text-muted">View details</p>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
