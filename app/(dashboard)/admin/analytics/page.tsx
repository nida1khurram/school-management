"use client";

import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Loader2, TrendingUp, DollarSign, Users, Award,
  BarChart3, Activity,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart as RePieChart, Pie, Cell,
} from "recharts";

const CHART_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface AttendanceTrend {
  month: string;
  present: number;
  absent: number;
  late: number;
  total: number;
  percentage: number;
}

interface FeeTrend {
  month: string;
  collected: number;
  pending: number;
}

interface GradeDist {
  name: string;
  value: number;
  color: string;
}

interface ClassPerformance {
  name: string;
  avgMarks: number;
  attendance: number;
}

export default function AdminAnalytics() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState("2026");
  const [attendanceTrends, setAttendanceTrends] = useState<AttendanceTrend[]>([]);
  const [feeTrends, setFeeTrends] = useState<FeeTrend[]>([]);
  const [gradeDist, setGradeDist] = useState<GradeDist[]>([]);
  const [classPerformance, setClassPerformance] = useState<ClassPerformance[]>([]);
  const [overallStats, setOverallStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    avgAttendance: 0,
    totalFeesCollected: 0,
    passingRate: 0,
  });

  const fetchData = async () => {
    setLoading(true);

    try {
      // 1. Attendance Trends (monthly percentage)
      const { data: attendance } = await supabase
        .from("attendance")
        .select("date, status")
        .gte("date", `${year}-01-01`)
        .lte("date", `${year}-12-31`)
        .order("date", { ascending: true });

      const attMonthMap: Record<string, { present: number; absent: number; late: number; total: number }> = {};
      MONTHS.forEach((m) => { attMonthMap[m] = { present: 0, absent: 0, late: 0, total: 0 }; });

      if (attendance) {
        attendance.forEach((a) => {
          const month = MONTHS[new Date(a.date).getMonth()];
          if (attMonthMap[month]) {
            attMonthMap[month].total += 1;
            if (a.status === "present") attMonthMap[month].present += 1;
            else if (a.status === "absent") attMonthMap[month].absent += 1;
            else if (a.status === "late") attMonthMap[month].late += 1;
          }
        });
      }

      const attTrends: AttendanceTrend[] = MONTHS
        .filter((m) => attMonthMap[m].total > 0)
        .map((m) => ({
          month: m,
          ...attMonthMap[m],
          percentage: Math.round((attMonthMap[m].present / attMonthMap[m].total) * 100),
        }));
      setAttendanceTrends(attTrends);

      const totalAttRecords = attendance?.length || 0;
      const totalPresent = attendance?.filter((a) => a.status === "present").length || 0;
      const avgAttPct = totalAttRecords > 0 ? Math.round((totalPresent / totalAttRecords) * 100) : 0;

      // 2. Fee Trends (monthly collected vs pending)
      const { data: invoices } = await supabase
        .from("fee_invoices")
        .select("total_amount, is_paid, month")
        .eq("academic_year", year);

      const feeMonthMap: Record<string, { collected: number; pending: number }> = {};
      MONTHS.forEach((m) => { feeMonthMap[m] = { collected: 0, pending: 0 }; });

      if (invoices) {
        invoices.forEach((inv) => {
          const m = inv.month ? inv.month.slice(0, 3) : "";
          if (feeMonthMap[m]) {
            if (inv.is_paid) feeMonthMap[m].collected += inv.total_amount;
            else feeMonthMap[m].pending += inv.total_amount;
          }
        });
      }

      setFeeTrends(
        MONTHS.filter((m) => feeMonthMap[m].collected > 0 || feeMonthMap[m].pending > 0)
          .map((m) => ({ month: m, ...feeMonthMap[m] }))
      );

      const totalCollected = Object.values(feeMonthMap).reduce((s, m) => s + m.collected, 0);

      // 3. Grade Distribution
      const { data: marks } = await supabase
        .from("marks")
        .select("grade")
        .gt("obtained_marks", 0);

      const gradeMap: Record<string, number> = { "A+": 0, "A": 0, "B": 0, "C": 0, "D": 0, "F": 0, "N/A": 0 };
      if (marks) {
        marks.forEach((m) => {
          const g = m.grade || "N/A";
          if (gradeMap[g] !== undefined) gradeMap[g] += 1;
          else gradeMap[g] = 1;
        });
      }

      const gradeColors: Record<string, string> = {
        "A+": "#10b981", "A": "#34d399", "B": "#fbbf24", "C": "#f59e0b", "D": "#f97316", "F": "#ef4444", "N/A": "#9ca3af",
      };

      setGradeDist(
        Object.entries(gradeMap)
          .filter(([, v]) => v > 0)
          .map(([name, value]) => ({ name, value, color: gradeColors[name] || "#9ca3af" }))
      );

      const totalGraded = Object.entries(gradeMap).filter(([k]) => k !== "N/A").reduce((s, [, v]) => s + v, 0);
      const passed = Object.entries(gradeMap).filter(([k]) => k !== "F" && k !== "N/A").reduce((s, [, v]) => s + v, 0);
      const passingRate = totalGraded > 0 ? Math.round((passed / totalGraded) * 100) : 0;

      // 4. Class Performance (avg marks + attendance)
      const { data: classes } = await supabase.from("classes").select("id, name");

      if (classes) {
        const perf: ClassPerformance[] = [];
        for (const cls of classes) {
          const { data: clsStudents } = await supabase
            .from("students")
            .select("id")
            .eq("class_id", cls.id)
            .eq("is_active", true);

          if (!clsStudents || clsStudents.length === 0) continue;
          const studentIds = clsStudents.map((s) => s.id);

          // Avg marks
          const { data: clsMarks } = await supabase
            .from("marks")
            .select("obtained_marks, total_marks")
            .in("student_id", studentIds);

          let totalPct = 0;
          let markCount = 0;
          if (clsMarks) {
            clsMarks.forEach((m) => {
              if (m.total_marks > 0) {
                totalPct += (m.obtained_marks / m.total_marks) * 100;
                markCount += 1;
              }
            });
          }

          // Attendance %
          const { data: clsAtt } = await supabase
            .from("attendance")
            .select("status")
            .in("student_id", studentIds);

          const totalAtt = clsAtt?.length || 0;
          const presentAtt = clsAtt?.filter((a) => a.status === "present").length || 0;
          const attPct = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 0;

          perf.push({
            name: cls.name,
            avgMarks: markCount > 0 ? Math.round(totalPct / markCount) : 0,
            attendance: attPct,
          });
        }
        setClassPerformance(perf);
      }

      // Stats
      const { count: sCount } = await supabase.from("students").select("*", { count: "exact", head: true }).eq("is_active", true);
      const { count: tCount } = await supabase.from("teachers").select("*", { count: "exact", head: true });

      setOverallStats({
        totalStudents: sCount || 0,
        totalTeachers: tCount || 0,
        avgAttendance: avgAttPct,
        totalFeesCollected: totalCollected,
        passingRate,
      });

    } catch (err) {
      console.error("Analytics fetch error:", err);
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border bg-surface p-3 shadow-lg">
          <p className="mb-1 text-sm font-medium text-text">{label}</p>
          {payload.map((entry: any, idx: number) => (
            <p key={idx} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {typeof entry.value === "number" ? entry.value.toLocaleString() : entry.value}
              {entry.name.includes("Rs.") || entry.name === "Collected" || entry.name === "Pending" ? "" : "%"}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link href="/admin" className="mb-4 inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-text">Analytics</h1>
          <p className="text-sm text-text-muted">School-wide statistics and trends</p>
        </div>

        {/* Year filter */}
        <div className="card mb-6 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Activity className="h-5 w-5 text-text-muted" />
            <span className="text-sm font-medium text-text">Academic Year:</span>
            <input type="text" value={year} onChange={(e) => setYear(e.target.value)} className="input-field w-24" />
            <button onClick={fetchData} className="btn-primary ml-auto">
              <BarChart3 className="h-4 w-4" /> Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <>
            {/* Overall Stats */}
            <div className="mb-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Students", value: overallStats.totalStudents, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
                { label: "Teachers", value: overallStats.totalTeachers, icon: Award, color: "text-emerald-600", bg: "bg-emerald-50" },
                { label: "Avg Attendance", value: `${overallStats.avgAttendance}%`, icon: TrendingUp, color: "text-amber-600", bg: "bg-amber-50" },
                { label: "Fees Collected", value: `Rs.${(overallStats.totalFeesCollected / 1000).toFixed(0)}k`, icon: DollarSign, color: "text-purple-600", bg: "bg-purple-50" },
                { label: "Passing Rate", value: `${overallStats.passingRate}%`, icon: Activity, color: "text-rose-600", bg: "bg-rose-50" },
                { label: "Grade A+ Rate", value: gradeDist.find((g) => g.name === "A+")?.value || 0, icon: Award, color: "text-cyan-600", bg: "bg-cyan-50" },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="card p-3 text-center">
                    <div className={`mx-auto mb-2 inline-flex rounded-lg p-1.5 ${stat.bg}`}>
                      <Icon className={`h-4 w-4 ${stat.color}`} />
                    </div>
                    <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
                    <p className="text-[10px] text-text-muted">{stat.label}</p>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Attendance Trends - Line Chart */}
              <div className="card p-6">
                <h3 className="mb-1 text-lg font-semibold text-text">Attendance Trends</h3>
                <p className="mb-6 text-sm text-text-muted">Monthly attendance percentage for {year}</p>
                {attendanceTrends.length === 0 ? (
                  <div className="flex h-64 items-center justify-center"><p className="text-text-muted">No data</p></div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={attendanceTrends} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(v) => `${v}%`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line type="monotone" dataKey="percentage" name="Attendance %" stroke="#3b82f6" strokeWidth={2}
                        dot={{ fill: "#3b82f6", r: 4 }} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="present" name="Present Days" stroke="#10b981" strokeWidth={1.5}
                        dot={{ fill: "#10b981", r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Fee Collection Trends - Bar Chart */}
              <div className="card p-6">
                <h3 className="mb-1 text-lg font-semibold text-text">Fee Collection Trends</h3>
                <p className="mb-6 text-sm text-text-muted">Monthly collected vs pending fees in {year}</p>
                {feeTrends.length === 0 ? (
                  <div className="flex h-64 items-center justify-center"><p className="text-text-muted">No data</p></div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={feeTrends} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                      <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(v) => `Rs.${(v / 1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Grade Distribution - Pie Chart */}
              <div className="card p-6">
                <h3 className="mb-1 text-lg font-semibold text-text">Grade Distribution</h3>
                <p className="mb-6 text-sm text-text-muted">All-time grade breakdown across all classes</p>
                {gradeDist.length === 0 ? (
                  <div className="flex h-64 items-center justify-center"><p className="text-text-muted">No marks data</p></div>
                ) : (
                  <div className="flex flex-col items-center">
                    <ResponsiveContainer width="100%" height={260}>
                      <RePieChart>
                        <Pie
                          data={gradeDist}
                          cx="50%" cy="50%"
                          innerRadius={55} outerRadius={100}
                          paddingAngle={3}
                          dataKey="value" nameKey="name"
                          label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                        >
                          {gradeDist.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: any) => `${value} students`} />
                      </RePieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                      {gradeDist.map((entry) => (
                        <div key={entry.name} className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: entry.color }} />
                          <span className="text-xs text-text capitalize">{entry.name}</span>
                          <span className="text-xs font-medium text-text">{entry.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Class Performance - Bar Chart */}
              <div className="card p-6">
                <h3 className="mb-1 text-lg font-semibold text-text">Class Performance</h3>
                <p className="mb-6 text-sm text-text-muted">Average marks and attendance by class</p>
                {classPerformance.length === 0 ? (
                  <div className="flex h-64 items-center justify-center"><p className="text-text-muted">No class data</p></div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={classPerformance} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9ca3af" angle={-20} textAnchor="end" height={50} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(v) => `${v}%`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar dataKey="avgMarks" name="Avg Marks %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="attendance" name="Attendance %" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Attendance vs Fee Correlation */}
            {attendanceTrends.length > 0 && feeTrends.length > 0 && (
              <div className="mt-6 card p-6">
                <h3 className="mb-4 text-lg font-semibold text-text">Year Summary</h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: "Best Attendance Month",
                      value: attendanceTrends.reduce((best, curr) => curr.percentage > best.percentage ? curr : best, attendanceTrends[0]).month,
                      icon: TrendingUp,
                      color: "text-emerald-600",
                      bg: "bg-emerald-50",
                    },
                    {
                      label: "Highest Collection Month",
                      value: feeTrends.reduce((best, curr) => curr.collected > best.collected ? curr : best, feeTrends[0]).month,
                      icon: DollarSign,
                      color: "text-blue-600",
                      bg: "bg-blue-50",
                    },
                    {
                      label: "Overall Attendance",
                      value: `${overallStats.avgAttendance}%`,
                      icon: Users,
                      color: "text-amber-600",
                      bg: "bg-amber-50",
                    },
                    {
                      label: "Total Collected",
                      value: `Rs. ${overallStats.totalFeesCollected.toLocaleString()}`,
                      icon: DollarSign,
                      color: "text-purple-600",
                      bg: "bg-purple-50",
                    },
                  ].map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div key={stat.label} className="rounded-lg bg-surface-muted p-4">
                        <div className="mb-2 flex items-center gap-2">
                          <div className={`rounded-lg p-1.5 ${stat.bg}`}>
                            <Icon className={`h-4 w-4 ${stat.color}`} />
                          </div>
                          <span className="text-sm text-text-muted">{stat.label}</span>
                        </div>
                        <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
