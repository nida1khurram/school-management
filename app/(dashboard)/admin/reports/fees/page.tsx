"use client";

import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback, Fragment } from "react";
import {
  Search, Calendar, Download, Loader2,
  Users, BarChart3, PieChart, DollarSign, FileDown,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart as RePieChart, Pie, Cell,
} from "recharts";
import { format } from "date-fns";
import { exportCsv } from "@/lib/export-csv";

interface ClassInfo { id: string; name: string; grade: string; section: string; }
interface MonthlyData {
  class_name: string;
  class_id: string;
  months: { month: string; total: number; paid: number; unpaid: number; collection: number }[];
}
interface StudentSearch {
  id: string;
  roll_number: string | null;
  profiles: { name: string } | null;
}
interface YearlyInvoice {
  id: string;
  invoice_number: string | null;
  fee_type: string | null;
  amount: number;
  total_amount: number;
  month: string | null;
  is_paid: boolean;
  due_date: string;
  payments: { amount: number; paid_at: string }[] | null;
}
interface MonthlyCollection {
  month: string;
  collection: number;
  count: number;
}
interface FeeTypeDist {
  name: string;
  value: number;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const CHART_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

export default function FeeReports() {
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<"grid" | "yearly" | "charts">("grid");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --- Tab 1: Monthly Paid/Unpaid Grid ---
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [gridYear, setGridYear] = useState("2026");

  // --- Tab 2: Yearly Report Per Student ---
  const [studentSearch, setStudentSearch] = useState("");
  const [studentResults, setStudentResults] = useState<StudentSearch[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentSearch | null>(null);
  const [yearlyInvoices, setYearlyInvoices] = useState<YearlyInvoice[]>([]);
  const [studentYear, setStudentYear] = useState("2026");
  const [searchingStudent, setSearchingStudent] = useState(false);

  // --- Tab 3: Charts ---
  const [monthlyCollection, setMonthlyCollection] = useState<MonthlyCollection[]>([]);
  const [feeTypeDist, setFeeTypeDist] = useState<FeeTypeDist[]>([]);
  const [chartYear, setChartYear] = useState("2026");

  // Load classes once
  useEffect(() => {
    supabase.from("classes").select("id, name, grade, section").order("grade").then(({ data }) => {
      if (data) setClasses(data);
    });
  }, []);

  // --- Fetch Monthly Grid ---
  const fetchMonthlyGrid = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch all invoices for the year with student → class join
      const { data: invoices } = await supabase
        .from("fee_invoices")
        .select(`id, student_id, amount, total_amount, month, is_paid, academic_year, students!inner(class_id, roll_number)`)
        .eq("academic_year", gridYear);

      if (!invoices) { setMonthlyData([]); setLoading(false); return; }

      // Group by class_id → month
      const classMap: Record<string, Record<string, { total: number; paid: number; unpaid: number; collection: number }>> = {};
      const classNames: Record<string, string> = {};
      classes.forEach((c) => { classNames[c.id] = c.name; });

      invoices.forEach((inv: any) => {
        const cid = inv.students?.class_id || "none";
        const m = inv.month || "Unknown";
        if (!classMap[cid]) classMap[cid] = {};
        if (!classMap[cid][m]) classMap[cid][m] = { total: 0, paid: 0, unpaid: 0, collection: 0 };
        classMap[cid][m].total += 1;
        if (inv.is_paid) {
          classMap[cid][m].paid += 1;
          classMap[cid][m].collection += inv.total_amount;
        } else {
          classMap[cid][m].unpaid += 1;
        }
      });

      const data: MonthlyData[] = Object.entries(classMap).map(([cid, months]) => ({
        class_name: classNames[cid] || "Unassigned",
        class_id: cid,
        months: MONTHS.map((m) => ({
          month: m,
          total: months[m]?.total || 0,
          paid: months[m]?.paid || 0,
          unpaid: months[m]?.unpaid || 0,
          collection: months[m]?.collection || 0,
        })),
      }));

      setMonthlyData(data.sort((a, b) => a.class_name.localeCompare(b.class_name)));
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }, [gridYear, classes]);

  useEffect(() => { if (classes.length) fetchMonthlyGrid(); }, [fetchMonthlyGrid, classes.length]);

  // --- Fetch Yearly Student Report ---
  const searchStudents = async (q: string) => {
    if (q.length < 2) { setStudentResults([]); return; }
    setSearchingStudent(true);
    const { data } = await supabase
      .from("students")
      .select("id, roll_number, profiles!inner(name)")
      .ilike("profiles.name", `%${q}%`)
      .limit(10);
    if (data) setStudentResults(data as unknown as StudentSearch[]);
    setSearchingStudent(false);
  };

  const fetchYearlyReport = useCallback(async () => {
    if (!selectedStudent) return;
    setLoading(true);
    const { data } = await supabase
      .from("fee_invoices")
      .select("id, invoice_number, fee_type, amount, total_amount, month, is_paid, due_date, payments(id, amount, paid_at)")
      .eq("student_id", selectedStudent.id)
      .eq("academic_year", studentYear)
      .order("created_at", { ascending: false });
    if (data) setYearlyInvoices(data as unknown as YearlyInvoice[]);
    setLoading(false);
  }, [selectedStudent, studentYear]);

  useEffect(() => { if (selectedStudent) fetchYearlyReport(); }, [fetchYearlyReport]);

  // --- Fetch Charts Data ---
  const fetchChartData = useCallback(async () => {
    setLoading(true);
    try {
      // Monthly collection from payments
      const { data: payments } = await supabase
        .from("payments")
        .select("amount, paid_at, fee_invoices!invoice_id(academic_year)")
        .eq("fee_invoices.academic_year", chartYear)
        .order("paid_at", { ascending: true });

      if (payments) {
        const monthMap: Record<string, { collection: number; count: number }> = {};
        MONTHS.forEach((m) => { monthMap[m] = { collection: 0, count: 0 }; });
        payments.forEach((p: any) => {
          if (p.paid_at) {
            const m = format(new Date(p.paid_at), "MMMM");
            if (monthMap[m]) {
              monthMap[m].collection += p.amount;
              monthMap[m].count += 1;
            }
          }
        });
        setMonthlyCollection(
          MONTHS.filter((m) => monthMap[m].count > 0).map((m) => ({
            month: m.slice(0, 3),
            collection: monthMap[m].collection,
            count: monthMap[m].count,
          }))
        );
      }

      // Fee type distribution from invoices
      const { data: invoices } = await supabase
        .from("fee_invoices")
        .select("fee_type, total_amount")
        .eq("academic_year", chartYear)
        .eq("is_paid", true);

      if (invoices) {
        const typeMap: Record<string, number> = {};
        invoices.forEach((inv: any) => {
          const t = inv.fee_type || "other";
          typeMap[t] = (typeMap[t] || 0) + inv.total_amount;
        });
        setFeeTypeDist(
          Object.entries(typeMap).map(([name, value]) => ({ name, value }))
        );
      }
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }, [chartYear]);

  useEffect(() => { fetchChartData(); }, [fetchChartData]);

  // --- Yearly Report Summary ---
  const yearlySummary = yearlyInvoices.reduce(
    (acc, inv) => ({
      total: acc.total + inv.total_amount,
      paid: inv.is_paid ? acc.paid + inv.total_amount : acc.paid,
      unpaid: inv.is_paid ? acc.unpaid : acc.unpaid + inv.total_amount,
      count: acc.count + 1,
      paidCount: inv.is_paid ? acc.paidCount + 1 : acc.paidCount,
    }),
    { total: 0, paid: 0, unpaid: 0, count: 0, paidCount: 0 }
  );

  // --- Export ---
  const exportGridCsv = () => {
    const rows: Record<string, unknown>[] = [];
    monthlyData.forEach((row) => {
      row.months.forEach((m) => {
        rows.push({
          class: row.class_name,
          month: m.month,
          total: m.total,
          paid: m.paid,
          unpaid: m.unpaid,
          collection: m.collection,
        });
      });
    });
    exportCsv(
      rows,
      [
        { header: "Class", key: "class" },
        { header: "Month", key: "month" },
        { header: "Total Invoices", key: "total" },
        { header: "Paid", key: "paid" },
        { header: "Unpaid", key: "unpaid" },
        { header: "Collection (Rs.)", key: "collection" },
      ],
      `fee-grid-${gridYear}`
    );
  };

  const exportYearlyCsv = () => {
    if (!selectedStudent) return;
    exportCsv(
      yearlyInvoices.map((inv) => ({
        invoice: inv.invoice_number || "",
        fee_type: inv.fee_type || "",
        month: inv.month || "",
        amount: inv.total_amount,
        due_date: inv.due_date ? new Date(inv.due_date).toLocaleDateString() : "",
        status: inv.is_paid ? "Paid" : "Unpaid",
        paid_on: inv.payments?.[0]?.paid_at ? new Date(inv.payments[0].paid_at).toLocaleDateString() : "",
      })),
      [
        { header: "Invoice #", key: "invoice" },
        { header: "Fee Type", key: "fee_type" },
        { header: "Month", key: "month" },
        { header: "Amount (Rs.)", key: "amount" },
        { header: "Due Date", key: "due_date" },
        { header: "Status", key: "status" },
        { header: "Paid On", key: "paid_on" },
      ],
      `fee-${selectedStudent.profiles?.name?.replace(/\s+/g, "-") || "student"}-${studentYear}`
    );
  };

  // --- Custom Tooltip ---
  interface CustomTooltipProps {
    active?: boolean;
    payload?: any[];
    label?: string;
  }

  const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border bg-surface p-3 shadow-lg">
          <p className="text-sm font-medium text-text">{label}</p>
          {payload.map((entry: any, idx: number) => (
            <p key={idx} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: Rs. {entry.value.toLocaleString()}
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
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">Fee Reports</h1>
            <p className="text-sm text-text-muted">Monthly fee collection reports & analysis</p>
          </div>
          <div className="flex items-center gap-2">
            {activeTab === "grid" && monthlyData.length > 0 && (
              <button onClick={exportGridCsv} className="btn-secondary">
                <FileDown className="h-4 w-4" /> Export Grid
              </button>
            )}
            {activeTab === "yearly" && selectedStudent && yearlyInvoices.length > 0 && (
              <button onClick={exportYearlyCsv} className="btn-secondary">
                <FileDown className="h-4 w-4" /> Export CSV
              </button>
            )}
            <button onClick={() => window.print()} className="btn-secondary">
              <Download className="h-4 w-4" /> Print
            </button>
          </div>
        </div>

        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-lg border border-border bg-surface p-1">
          {[
            { key: "grid" as const, label: "Paid/Unpaid Grid", icon: Calendar },
            { key: "yearly" as const, label: "Yearly Report", icon: Users },
            { key: "charts" as const, label: "Charts", icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => { setError(""); setActiveTab(tab.key); }}
                className={`flex items-center justify-center gap-2 flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab.key ? "bg-primary text-white shadow-sm" : "text-text-muted hover:text-text"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ===== TAB 1: MONTHLY PAID/UNPAID GRID ===== */}
        {activeTab === "grid" && (
          <div>
            <div className="card mb-6 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Calendar className="h-5 w-5 text-text-muted" />
                <span className="text-sm font-medium text-text">Academic Year:</span>
                <input
                  type="text"
                  value={gridYear}
                  onChange={(e) => setGridYear(e.target.value)}
                  className="input-field w-24"
                />
                <button onClick={fetchMonthlyGrid} className="btn-primary ml-auto">
                  <BarChart3 className="h-4 w-4" /> Refresh
                </button>
              </div>
            </div>

            <div className="card overflow-hidden">
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : monthlyData.length === 0 ? (
                <div className="py-16 text-center">
                  <Calendar className="mx-auto mb-3 h-10 w-10 text-text-muted" />
                  <p className="text-text-muted">No fee data for {gridYear}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted">
                        <th className="sticky left-0 z-10 bg-surface-muted px-3 py-3 font-medium text-text-muted">
                          Class
                        </th>
                        <th className="px-2 py-3 text-center font-medium text-text-muted">Total</th>
                        {MONTHS.map((m) => (
                          <th key={m} className="px-2 py-3 text-center font-medium text-text-muted" colSpan={2}>
                            {m.slice(0, 3)}
                          </th>
                        ))}
                      </tr>
                      <tr className="border-b border-border bg-surface-muted/50">
                        <th className="sticky left-0 z-10 bg-surface-muted/50 px-3 py-2 font-medium text-text-muted"></th>
                        <th className="px-2 py-2 text-center text-[10px] text-text-muted">Invoices</th>
                        {MONTHS.map((m) => (
                          <Fragment key={`${m}-headers`}>
                            <th className="px-1 py-2 text-center text-[10px] text-emerald-600">Paid</th>
                            <th className="px-1 py-2 text-center text-[10px] text-red-600">Unpaid</th>
                          </Fragment>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyData.map((row) => {
                        const totalInvoices = row.months.reduce((s, m) => s + m.total, 0);
                        return (
                          <tr key={row.class_id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                            <td className="sticky left-0 z-10 bg-surface px-3 py-3 font-medium text-text">
                              {row.class_name}
                            </td>
                            <td className="px-2 py-3 text-center font-semibold text-text">
                              {totalInvoices}
                            </td>
                            {row.months.map((m) => (
                              <Fragment key={m.month}>
                                <td className={`px-1 py-3 text-center font-medium ${
                                  m.paid > 0 ? "text-emerald-600" : "text-text-muted"
                                }`}>
                                  {m.paid || "-"}
                                </td>
                                <td className={`px-1 py-3 text-center font-medium ${
                                  m.unpaid > 0 ? "text-red-600" : "text-text-muted"
                                }`}>
                                  {m.unpaid || "-"}
                                </td>
                              </Fragment>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Summary Cards */}
            {monthlyData.length > 0 && (
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {[
                  {
                    label: "Total Invoices",
                    value: monthlyData.reduce((s, r) => s + r.months.reduce((sm, m) => sm + m.total, 0), 0),
                    icon: DollarSign,
                    color: "text-blue-600",
                    bg: "bg-blue-50",
                  },
                  {
                    label: "Paid",
                    value: monthlyData.reduce((s, r) => s + r.months.reduce((sm, m) => sm + m.paid, 0), 0),
                    icon: BarChart3,
                    color: "text-emerald-600",
                    bg: "bg-emerald-50",
                  },
                  {
                    label: "Unpaid",
                    value: monthlyData.reduce((s, r) => s + r.months.reduce((sm, m) => sm + m.unpaid, 0), 0),
                    icon: PieChart,
                    color: "text-red-600",
                    bg: "bg-red-50",
                  },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div key={stat.label} className="card p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <div className={`rounded-lg p-2.5 ${stat.bg}`}>
                          <Icon className={`h-5 w-5 ${stat.color}`} />
                        </div>
                      </div>
                      <p className="text-2xl font-bold text-text">{stat.value.toLocaleString()}</p>
                      <p className="text-sm text-text-muted">{stat.label}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ===== TAB 2: YEARLY REPORT PER STUDENT ===== */}
        {activeTab === "yearly" && (
          <div>
            <div className="card mb-6 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    placeholder="Search student by name..."
                    value={studentSearch}
                    onChange={(e) => {
                      setStudentSearch(e.target.value);
                      searchStudents(e.target.value);
                    }}
                    className="input-field pl-10"
                  />
                  {searchingStudent && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-text-muted" />
                  )}
                  {studentResults.length > 0 && !selectedStudent && (
                    <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-surface shadow-lg">
                      {studentResults.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => {
                            setSelectedStudent(s);
                            setStudentResults([]);
                            setStudentSearch(s.profiles?.name || "");
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-surface-muted"
                        >
                          <span className="font-medium text-text">{s.profiles?.name}</span>
                          {s.roll_number && (
                            <span className="text-text-muted">({s.roll_number})</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-sm font-medium text-text">Year:</span>
                <input
                  type="text"
                  value={studentYear}
                  onChange={(e) => setStudentYear(e.target.value)}
                  className="input-field w-24"
                />
                {selectedStudent && (
                  <button
                    onClick={() => { setSelectedStudent(null); setStudentSearch(""); setYearlyInvoices([]); }}
                    className="btn-secondary text-sm"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {selectedStudent && (
              <>
                {/* Summary Cards */}
                <div className="mb-6 grid gap-4 sm:grid-cols-4">
                  {[
                    { label: "Total Due", value: yearlySummary.total, color: "text-blue-600", bg: "bg-blue-50" },
                    { label: "Paid", value: yearlySummary.paid, color: "text-emerald-600", bg: "bg-emerald-50" },
                    { label: "Remaining", value: yearlySummary.unpaid, color: "text-red-600", bg: "bg-red-50" },
                    { label: "Collection Rate", value: yearlySummary.total > 0 ? `${Math.round((yearlySummary.paid / yearlySummary.total) * 100)}%` : "0%", color: "text-purple-600", bg: "bg-purple-50" },
                  ].map((stat) => {
                    const Icon = stat.label === "Total Due" ? DollarSign : stat.label === "Paid" ? BarChart3 : stat.label === "Remaining" ? PieChart : Calendar;
                    return (
                      <div key={stat.label} className="card p-4">
                        <div className="mb-2 flex items-center justify-between">
                          <div className={`rounded-lg p-2 ${stat.bg}`}>
                            <Icon className={`h-4 w-4 ${stat.color}`} />
                          </div>
                        </div>
                        <p className={`text-xl font-bold ${stat.color}`}>
                          {typeof stat.value === "number" ? `Rs. ${stat.value.toLocaleString()}` : stat.value}
                        </p>
                        <p className="text-xs text-text-muted">{stat.label}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Invoices Table */}
                <div className="card overflow-hidden">
                  <div className="border-b border-border px-4 py-3">
                    <h3 className="font-semibold text-text">
                      Invoices for {selectedStudent.profiles?.name}
                      <span className="ml-2 text-sm font-normal text-text-muted">({studentYear})</span>
                    </h3>
                  </div>
                  {loading ? (
                    <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                  ) : yearlyInvoices.length === 0 ? (
                    <div className="py-16 text-center">
                      <DollarSign className="mx-auto mb-3 h-10 w-10 text-text-muted" />
                      <p className="text-text-muted">No invoices for this student in {studentYear}</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-border bg-surface-muted">
                            <th className="px-4 py-3 font-medium text-text-muted">Invoice #</th>
                            <th className="px-4 py-3 font-medium text-text-muted">Type</th>
                            <th className="px-4 py-3 font-medium text-text-muted">Month</th>
                            <th className="px-4 py-3 font-medium text-text-muted">Amount</th>
                            <th className="px-4 py-3 font-medium text-text-muted">Due Date</th>
                            <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                            <th className="px-4 py-3 font-medium text-text-muted">Paid On</th>
                          </tr>
                        </thead>
                        <tbody>
                          {yearlyInvoices.map((inv) => (
                            <tr key={inv.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                              <td className="px-4 py-3 font-medium text-text">{inv.invoice_number || "-"}</td>
                              <td className="px-4 py-3"><span className="badge-info">{inv.fee_type || "N/A"}</span></td>
                              <td className="px-4 py-3 text-text">{inv.month || "-"}</td>
                              <td className="px-4 py-3 font-semibold text-text">Rs. {inv.total_amount.toLocaleString()}</td>
                              <td className="px-4 py-3 text-text">{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : "-"}</td>
                              <td className="px-4 py-3">
                                <span className={inv.is_paid ? "badge-success" : "badge-danger"}>
                                  {inv.is_paid ? "Paid" : "Unpaid"}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-text">
                                {inv.payments?.[0]?.paid_at ? new Date(inv.payments[0].paid_at).toLocaleDateString() : "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ===== TAB 3: CHARTS ===== */}
        {activeTab === "charts" && (
          <div>
            <div className="card mb-6 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <BarChart3 className="h-5 w-5 text-text-muted" />
                <span className="text-sm font-medium text-text">Academic Year:</span>
                <input
                  type="text"
                  value={chartYear}
                  onChange={(e) => setChartYear(e.target.value)}
                  className="input-field w-24"
                />
                <button onClick={fetchChartData} className="btn-primary ml-auto">
                  <BarChart3 className="h-4 w-4" /> Refresh
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Bar Chart: Monthly Collection */}
                <div className="card p-6">
                  <h3 className="mb-1 text-lg font-semibold text-text">Monthly Fee Collection</h3>
                  <p className="mb-6 text-sm text-text-muted">Total amount collected per month in {chartYear}</p>
                  {monthlyCollection.length === 0 ? (
                    <div className="flex h-64 items-center justify-center">
                      <p className="text-text-muted">No payment data for {chartYear}</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart data={monthlyCollection} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                        <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(v) => `Rs.${(v / 1000).toFixed(0)}k`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Bar dataKey="collection" name="Collection" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Pie Chart: Fee Type Distribution */}
                <div className="card p-6">
                  <h3 className="mb-1 text-lg font-semibold text-text">Fee Type Distribution</h3>
                  <p className="mb-6 text-sm text-text-muted">Breakdown of collected fees by type in {chartYear}</p>
                  {feeTypeDist.length === 0 ? (
                    <div className="flex h-64 items-center justify-center">
                      <p className="text-text-muted">No fee data for {chartYear}</p>
                    </div>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height={260}>
                        <RePieChart>
                          <Pie
                            data={feeTypeDist}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={3}
                            dataKey="value"
                            nameKey="name"
                            label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                          >
                            {feeTypeDist.map((_entry, index) => (
                              <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: any) => `Rs. ${(Number(value) || 0).toLocaleString()}`} />
                        </RePieChart>
                      </ResponsiveContainer>
                      {/* Legend */}
                      <div className="mt-4 flex flex-wrap justify-center gap-3">
                        {feeTypeDist.map((entry, idx) => (
                          <div key={entry.name} className="flex items-center gap-1.5">
                            <div
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                            />
                            <span className="text-xs text-text capitalize">{entry.name}</span>
                            <span className="text-xs font-medium text-text">
                              Rs. {entry.value.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Collection Summary */}
                {monthlyCollection.length > 0 && (
                  <div className="lg:col-span-2 card p-6">
                    <h3 className="mb-4 text-lg font-semibold text-text">Collection Summary</h3>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {[
                        {
                          label: "Total Collection",
                          value: monthlyCollection.reduce((s, m) => s + m.collection, 0),
                          color: "text-blue-600",
                          icon: DollarSign,
                        },
                        {
                          label: "Total Transactions",
                          value: monthlyCollection.reduce((s, m) => s + m.count, 0),
                          color: "text-emerald-600",
                          icon: BarChart3,
                        },
                        {
                          label: "Average Per Month",
                          value: monthlyCollection.length > 0
                            ? Math.round(monthlyCollection.reduce((s, m) => s + m.collection, 0) / monthlyCollection.length)
                            : 0,
                          color: "text-purple-600",
                          icon: PieChart,
                        },
                      ].map((stat) => {
                        const Icon = stat.icon;
                        return (
                          <div key={stat.label} className="rounded-lg bg-surface-muted p-4">
                            <div className="mb-2 flex items-center gap-2">
                              <Icon className={`h-4 w-4 ${stat.color}`} />
                              <span className="text-sm text-text-muted">{stat.label}</span>
                            </div>
                            <p className={`text-2xl font-bold ${stat.color}`}>
                              Rs. {stat.value.toLocaleString()}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
