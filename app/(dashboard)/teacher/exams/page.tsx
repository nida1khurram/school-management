"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar, Loader2, BookOpen, Clock, GraduationCap, ArrowLeft,
} from "lucide-react";

interface ClassInfo { id: string; name: string; }
interface ExamSchedule {
  exam_type: string;
  subject: string;
  exam_date: string;
  class_name: string;
  total_marks: number;
}

export default function TeacherExams() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [exams, setExams] = useState<ExamSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) return;
    const fetchData = async () => {
      // Get teacher's classes
      const { data: classData } = await supabase
        .from("classes")
        .select("id, name")
        .eq("teacher_id", profile.id)
        .order("name");

      if (!classData || classData.length === 0) {
        setLoading(false);
        return;
      }
      setClasses(classData);

      // Get exam schedules for these classes
      const classIds = classData.map((c) => c.id);
      const classMap: Record<string, string> = {};
      classData.forEach((c) => { classMap[c.id] = c.name; });

      const { data: marks } = await supabase
        .from("marks")
        .select("exam_type, subject, exam_date, class_id, total_marks")
        .in("class_id", classIds)
        .order("exam_date", { ascending: false });

      if (marks) {
        const seen = new Set<string>();
        const unique: ExamSchedule[] = [];
        marks.forEach((m: any) => {
          const key = `${m.class_id}|${m.exam_type}|${m.subject}|${m.exam_date}`;
          if (!seen.has(key)) {
            seen.add(key);
            unique.push({
              exam_type: m.exam_type,
              subject: m.subject,
              exam_date: m.exam_date,
              class_name: classMap[m.class_id] || "Unknown",
              total_marks: m.total_marks,
            });
          }
        });
        setExams(unique);
      }
      setLoading(false);
    };
    fetchData();
  }, [profile?.id]);

  const now = new Date();
  const upcoming = exams.filter((e) => new Date(e.exam_date) >= now)
    .sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime());
  const past = exams.filter((e) => new Date(e.exam_date) < now);

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link href="/teacher" className="mb-4 inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-text">Exam Schedule</h1>
          <p className="text-sm text-text-muted">View exams for your classes</p>
        </div>

        {classes.length === 0 ? (
          <div className="card py-16 text-center">
            <GraduationCap className="mx-auto mb-3 h-10 w-10 text-text-muted" />
            <p className="text-text-muted">No classes assigned to you.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : exams.length === 0 ? (
          <div className="card py-16 text-center">
            <Calendar className="mx-auto mb-3 h-10 w-10 text-text-muted" />
            <p className="text-text-muted">No exams scheduled for your classes yet.</p>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="mb-6 grid gap-4 sm:grid-cols-4">
              {[
                { label: "Total Exams", value: exams.length, icon: BookOpen, color: "text-blue-600", bg: "bg-blue-50" },
                { label: "Upcoming", value: upcoming.length, icon: Calendar, color: "text-emerald-600", bg: "bg-emerald-50" },
                { label: "Completed", value: past.length, icon: Clock, color: "text-purple-600", bg: "bg-purple-50" },
                { label: "Classes", value: classes.length, icon: GraduationCap, color: "text-amber-600", bg: "bg-amber-50" },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="card p-4">
                    <div className={`mb-3 inline-flex rounded-lg p-2 ${stat.bg}`}>
                      <Icon className={`h-4 w-4 ${stat.color}`} />
                    </div>
                    <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                    <p className="text-xs text-text-muted">{stat.label}</p>
                  </div>
                );
              })}
            </div>

            {/* Upcoming Exams */}
            {upcoming.length > 0 && (
              <div className="mb-8">
                <h2 className="mb-4 text-lg font-semibold text-text flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-emerald-500" />
                  Upcoming Exams
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {upcoming.map((exam, idx) => (
                    <div key={idx} className="card-hover p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="rounded-lg bg-emerald-50 p-2">
                          <BookOpen className="h-5 w-5 text-emerald-600" />
                        </div>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          {Math.ceil((new Date(exam.exam_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))} days left
                        </span>
                      </div>
                      <h3 className="mb-1 text-base font-semibold text-text">{exam.exam_type}</h3>
                      <p className="mb-1 text-sm font-medium text-primary">{exam.subject}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
                        <span className="flex items-center gap-1">
                          <GraduationCap className="h-3.5 w-3.5" /> {exam.class_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(exam.exam_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        <span className="font-medium text-text">Total: {exam.total_marks}</span>
                      </div>
                      <Link
                        href="/teacher/marks"
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
                      >
                        Enter Marks
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Past Exams */}
            {past.length > 0 && (
              <div>
                <h2 className="mb-4 text-lg font-semibold text-text flex items-center gap-2">
                  <Clock className="h-5 w-5 text-purple-500" />
                  Past Exams
                </h2>
                <div className="card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border bg-surface-muted">
                          <th className="px-4 py-3 font-medium text-text-muted">Exam</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Subject</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Class</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Date</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Marks</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {past.map((exam, idx) => (
                          <tr key={idx} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                            <td className="px-4 py-3"><span className="badge-info">{exam.exam_type}</span></td>
                            <td className="px-4 py-3 font-medium text-text">{exam.subject}</td>
                            <td className="px-4 py-3 text-text">{exam.class_name}</td>
                            <td className="px-4 py-3 text-text">{new Date(exam.exam_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 font-medium text-text">{exam.total_marks}</td>
                            <td className="px-4 py-3"><span className="badge-success">Completed</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
