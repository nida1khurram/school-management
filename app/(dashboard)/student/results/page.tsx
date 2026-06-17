"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  Award, Loader2, ChevronDown, ChevronUp, TrendingUp, FileText,
} from "lucide-react";
import Link from "next/link";

interface MarkEntry {
  subject: string;
  exam_type: string;
  total_marks: number;
  obtained_marks: number;
  grade: string | null;
  created_at: string;
}

export default function StudentResults() {
  const supabase = createClient();
  const { profile, user } = useAuth();
  const [studentInfo, setStudentInfo] = useState<{ id: string; class_id: string | null; roll_number: string | null } | null>(null);
  const [marks, setMarks] = useState<MarkEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedExam, setExpandedExam] = useState<string | null>(null);

  // Fetch student record
  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from("students")
      .select("id, class_id, roll_number")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setStudentInfo(data);
      });
  }, [user?.id]);

  // Fetch marks
  useEffect(() => {
    if (!studentInfo?.id) return;
    supabase
      .from("marks")
      .select("subject, exam_type, total_marks, obtained_marks, grade, created_at")
      .eq("student_id", studentInfo.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setMarks(data as MarkEntry[]);
        setLoading(false);
      });
  }, [studentInfo?.id]);

  // Group by exam type
  const examGroups = marks.reduce((acc, m) => {
    if (!acc[m.exam_type]) acc[m.exam_type] = [];
    acc[m.exam_type].push(m);
    return acc;
  }, {} as Record<string, MarkEntry[]>);

  // Stats
  const totalMarks = marks.reduce((s, m) => s + m.total_marks, 0);
  const obtainedMarks = marks.reduce((s, m) => s + m.obtained_marks, 0);
  const avgPercentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">My Results</h1>
          <p className="text-sm text-text-muted">
            {studentInfo?.roll_number ? `Roll: ${studentInfo.roll_number}` : ""}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : marks.length === 0 ? (
          <div className="card py-16 text-center">
            <Award className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <h3 className="mb-1 text-lg font-semibold text-text">No Results Yet</h3>
            <p className="text-sm text-text-muted">Your marks will appear here once teachers enter them.</p>
          </div>
        ) : (
          <>
            {/* Report Card Link */}
            <div className="mb-4 flex justify-end">
              <Link
                href="/student/report-card"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-dark"
              >
                <FileText className="h-4 w-4" />
                View Full Report Card
              </Link>
            </div>
            {/* Summary Cards */}
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Subjects", value: marks.length, icon: Award, color: "text-blue-600", bg: "bg-blue-50" },
                { label: "Average", value: `${avgPercentage}%`, icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50" },
                { label: "Total Obtained", value: `${obtainedMarks}/${totalMarks}`, icon: Award, color: "text-purple-600", bg: "bg-purple-50" },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="card p-4">
                    <div className={`mb-2 inline-flex rounded-lg p-2 ${stat.bg}`}>
                      <Icon className={`h-4 w-4 ${stat.color}`} />
                    </div>
                    <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                    <p className="text-xs text-text-muted">{stat.label}</p>
                  </div>
                );
              })}
            </div>

            {/* Exam Groups */}
            <div className="space-y-4">
              {Object.entries(examGroups).map(([examType, entries]) => {
                const isExpanded = expandedExam === examType;
                const examPct = entries.reduce((s, m) => s + m.total_marks, 0) > 0
                  ? Math.round((entries.reduce((s, m) => s + m.obtained_marks, 0) / entries.reduce((s, m) => s + m.total_marks, 0)) * 100)
                  : 0;
                return (
                  <div key={examType} className="card overflow-hidden">
                    <button
                      onClick={() => setExpandedExam(isExpanded ? null : examType)}
                      className="flex w-full items-center justify-between px-4 py-3 transition-colors hover:bg-surface-muted"
                    >
                      <div className="flex items-center gap-3">
                        <Award className="h-5 w-5 text-text-muted" />
                        <span className="font-semibold text-text">{examType}</span>
                        <span className={`text-sm font-medium ${
                          examPct >= 80 ? "text-emerald-600" : examPct >= 60 ? "text-amber-600" : "text-red-600"
                        }`}>
                          {examPct}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-text-muted">
                          {entries.reduce((s, m) => s + m.obtained_marks, 0)}/{entries.reduce((s, m) => s + m.total_marks, 0)}
                        </span>
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-border">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="bg-surface-muted/50">
                              <th className="px-4 py-2 font-medium text-text-muted">Subject</th>
                              <th className="px-4 py-2 font-medium text-text-muted">Obtained</th>
                              <th className="px-4 py-2 font-medium text-text-muted">Total</th>
                              <th className="px-4 py-2 font-medium text-text-muted">Grade</th>
                            </tr>
                          </thead>
                          <tbody>
                            {entries.map((m, idx) => (
                              <tr key={idx} className="border-t border-border/50 transition-colors hover:bg-surface-muted/30">
                                <td className="px-4 py-2.5 font-medium text-text">{m.subject}</td>
                                <td className="px-4 py-2.5 text-text">{m.obtained_marks}</td>
                                <td className="px-4 py-2.5 text-text">{m.total_marks}</td>
                                <td className="px-4 py-2.5">
                                  <span className={`font-bold ${
                                    m.grade === "A+" || m.grade === "A" ? "text-emerald-600" :
                                    m.grade === "B" || m.grade === "C" ? "text-amber-600" :
                                    m.grade === "D" || m.grade === "F" ? "text-red-600" :
                                    "text-text-muted"
                                  }`}>
                                    {m.grade || "N/A"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
