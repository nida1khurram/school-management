"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { exportCsv } from "@/lib/export-csv";
import {
  ArrowLeft, Calendar, Loader2, TrendingUp, Clock, Check, X, Download,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

interface AttendanceStat {
  month: string;
  present: number;
  absent: number;
  late: number;
  leave: number;
  total: number;
}

interface AttendanceRecord {
  id: string;
  date: string;
  status: string;
  class_id: string | null;
  classes: { name: string } | null;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const STATUS_COLORS: Record<string, string> = {
  present: "#10b981",
  absent: "#ef4444",
  late: "#f59e0b",
  leave: "#8b5cf6",
};

const CHART_COLORS = ["#10b981", "#ef4444", "#f59e0b", "#8b5cf6"];

export default function StudentAttendanceReport() {
  const supabase = createClient();
  const { user } = useAuth();
  const [studentId, setStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState("2026");
  const [monthlyStats, setMonthlyStats] = useState<AttendanceStat[]>([]);
  const [recentRecords, setRecentRecords] = useState<AttendanceRecord[]>([]);
  const [overallStats, setOverallStats] = useState({
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    leave: 0,
    percentage: 0,
    streak: 0,
  });

  const fetchData = async (sid: string) => {
    setLoading(true);

    // Fetch all attendance records for this student in selected year
    const yearStart = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;

    const { data: records } = await supabase
      .from("attendance")
      .select("id, date, status, class_id, classes(name)")
      .eq("student_id", sid)
      .gte("date", yearStart)
      .lte("date", yearEnd)
      .order("date", { ascending: false });

    if (!records) { setLoading(false); return; }
    const typedRecords = records as unknown as AttendanceRecord[];

    // Build monthly stats
    const monthMap: Record<string, AttendanceStat> = {};
    MONTHS.forEach((m) => {
      monthMap[m] = { month: m, present: 0, absent: 0, late: 0, leave: 0, total: 0 };
    });

    let total = 0, present = 0, absent = 0, late = 0, leave = 0;

    records.forEach((r) => {
      const d = new Date(r.date);
      const monthName = MONTHS[d.getMonth()];
      if (monthMap[monthName]) {
        monthMap[monthName].total += 1;
        if (r.status === "present") monthMap[monthName].present += 1;
        else if (r.status === "absent") monthMap[monthName].absent += 1;
        else if (r.status === "late") monthMap[monthName].late += 1;
        else if (r.status === "leave") monthMap[monthName].leave += 1;
      }
      total += 1;
      if (r.status === "present") present += 1;
      else if (r.status === "absent") absent += 1;
      else if (r.status === "late") late += 1;
      else if (r.status === "leave") leave += 1;
    });

    setMonthlyStats(
      MONTHS.filter((m) => monthMap[m].total > 0).map((m) => monthMap[m])
    );

    setRecentRecords(typedRecords.slice(0, 50));

    // Calculate streak (consecutive present days going backwards from today)
    let streak = 0;
    const sortedAsc = [...typedRecords].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    for (let i = sortedAsc.length - 1; i >= 0; i--) {
      if (sortedAsc[i].status === "present") streak += 1;
      else break;
    }

    setOverallStats({
      total,
      present,
      absent,
      late,
      leave,
      percentage: total > 0 ? Math.round((present / total) * 100) : 0,
      streak,
    });

    setLoading(false);
  };

  useEffect(() => {
    if (!user?.id) return;
    const getStudent = async () => {
      const { data: student } = await supabase
        .from("students")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (student) {
        setStudentId(student.id);
        fetchData(student.id);
      } else {
        setLoading(false);
      }
    };
    getStudent();
  }, [user?.id]);

  useEffect(() => {
    if (studentId) fetchData(studentId);
  }, [year]);

  // Custom tooltip for chart
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border bg-surface p-3 shadow-lg">
          <p className="mb-1 text-sm font-medium text-text">{label}</p>
          {payload.map((entry: any, idx: number) => (
            <p key={idx} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const exportAttendanceCsv = () => {
    exportCsv(
      recentRecords.map((r) => ({
        date: new Date(r.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        day: new Date(r.date).toLocaleDateString("en-GB", { weekday: "long" }),
        class: r.classes?.name || "",
        status: r.status.charAt(0).toUpperCase() + r.status.slice(1),
      })),
      [
        { header: "Date", key: "date" },
        { header: "Day", key: "day" },
        { header: "Class", key: "class" },
        { header: "Status", key: "status" },
      ],
      `attendance-${year}`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "present": return "badge-success";
      case "absent": return "badge-danger";
      case "late": return "badge-warning";
      case "leave": return "badge-info";
      default: return "badge-default";
    }
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link href="/student" className="mb-4 inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-text">Attendance Report</h1>
          <p className="text-sm text-text-muted">View your attendance history and statistics</p>
        </div>

        {/* Year filter */}
        <div className="card mb-6 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Calendar className="h-5 w-5 text-text-muted" />
            <span className="text-sm font-medium text-text">Academic Year:</span>
            <input
              type="text"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="input-field w-24"
            />
            <button
              onClick={() => studentId && fetchData(studentId)}
              className="btn-primary"
            >
              <TrendingUp className="h-4 w-4" /> Refresh
            </button>
            <button onClick={exportAttendanceCsv} disabled={recentRecords.length === 0} className="btn-secondary">
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </div>

        {!studentId ? (
          <div className="card py-16 text-center">
            <Calendar className="mx-auto mb-3 h-10 w-10 text-text-muted" />
            <p className="text-text-muted">Student profile not found. Please contact admin.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : overallStats.total === 0 ? (
          <div className="card py-16 text-center">
            <Calendar className="mx-auto mb-3 h-10 w-10 text-text-muted" />
            <p className="text-text-muted">No attendance records found for {year}</p>
          </div>
        ) : (
          <>
            {/* Overall Stats Cards */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Attendance %", value: `${overallStats.percentage}%`, icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50" },
                { label: "Present Days", value: overallStats.present, icon: Check, color: "text-emerald-600", bg: "bg-emerald-50" },
                { label: "Absent Days", value: overallStats.absent, icon: X, color: "text-red-600", bg: "bg-red-50" },
                { label: "Late Days", value: overallStats.late, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
                { label: "Current Streak", value: `${overallStats.streak} days`, icon: TrendingUp, color: "text-purple-600", bg: "bg-purple-50" },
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

            {/* Bar Chart: Monthly Attendance Breakdown */}
            <div className="card mb-6 p-6">
              <h3 className="mb-1 text-lg font-semibold text-text">Monthly Attendance Breakdown</h3>
              <p className="mb-6 text-sm text-text-muted">Present, absent, late, and leave days per month in {year}</p>
              <ResponsiveContainer width="100%" height={360}>
                <BarChart data={monthlyStats} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="present" name="Present" fill={STATUS_COLORS.present} radius={[2, 2, 0, 0]} stackId="a" />
                  <Bar dataKey="absent" name="Absent" fill={STATUS_COLORS.absent} radius={[2, 2, 0, 0]} stackId="a" />
                  <Bar dataKey="late" name="Late" fill={STATUS_COLORS.late} radius={[2, 2, 0, 0]} stackId="a" />
                  <Bar dataKey="leave" name="Leave" fill={STATUS_COLORS.leave} radius={[2, 2, 0, 0]} stackId="a" />
                </BarChart>
              </ResponsiveContainer>
              {/* Legend */}
              <div className="mt-4 flex flex-wrap justify-center gap-4">
                {Object.entries(STATUS_COLORS).map(([status, color]) => (
                  <div key={status} className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                    <span className="text-sm text-text capitalize">{status}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Records Table */}
            <div className="card overflow-hidden">
              <div className="border-b border-border px-4 py-3">
                <h3 className="font-semibold text-text">Recent Attendance Records</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted">
                      <th className="px-4 py-3 font-medium text-text-muted">#</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Date</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Day</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Class</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentRecords.map((record, idx) => (
                      <tr
                        key={record.id}
                        className="border-b border-border transition-colors hover:bg-surface-muted/50"
                      >
                        <td className="px-4 py-3 text-text-muted">{idx + 1}</td>
                        <td className="px-4 py-3 font-medium text-text">
                          {new Date(record.date).toLocaleDateString("en-GB", {
                            day: "numeric", month: "short", year: "numeric",
                          })}
                        </td>
                        <td className="px-4 py-3 text-text">
                          {new Date(record.date).toLocaleDateString("en-GB", { weekday: "long" })}
                        </td>
                        <td className="px-4 py-3 text-text">{record.classes?.name || "—"}</td>
                        <td className="px-4 py-3">
                          <span className={getStatusBadge(record.status)}>
                            {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {recentRecords.length === 50 && (
                <div className="border-t border-border px-4 py-3 text-center text-sm text-text-muted">
                  Showing last 50 records
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
