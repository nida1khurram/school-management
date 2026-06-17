"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  DollarSign, Loader2, ChevronDown, ChevronUp,
  Check, Banknote, Calendar, X,
} from "lucide-react";

interface ChildInfo {
  id: string;
  roll_number: string | null;
  profiles: { name: string; email: string } | null;
  classes: { name: string; grade: string; section: string } | null;
}

interface FeeInvoice {
  id: string;
  student_id: string;
  invoice_number: string | null;
  fee_type: string | null;
  amount: number;
  total_amount: number;
  month: string | null;
  is_paid: boolean;
  due_date: string;
  academic_year: string | null;
  payments: { id: string; amount: number; paid_at: string; payment_method: string }[] | null;
}

const MONTH_ORDER = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function ParentFees() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [children, setChildren] = useState<ChildInfo[]>([]);
  const [selectedChild, setSelectedChild] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  // Fetch children
  useEffect(() => {
    if (!profile?.id) return;
    supabase
      .from("students")
      .select("id, roll_number, profiles!inner(name, email), classes(name, grade, section)")
      .eq("parent_id", profile.id)
      .then(({ data }) => {
        if (data) setChildren(data as unknown as ChildInfo[]);
        if (data?.length) setSelectedChild(data[0].id);
      });
  }, [profile?.id]);

  // Fetch invoices for selected child
  const fetchInvoices = useCallback(async () => {
    if (!selectedChild) return;
    setLoading(true);
    const { data } = await supabase
      .from("fee_invoices")
      .select("id, student_id, invoice_number, fee_type, amount, total_amount, month, is_paid, due_date, academic_year, payments(id, amount, paid_at, payment_method)")
      .eq("student_id", selectedChild)
      .order("created_at", { ascending: false });
    if (data) setInvoices(data as unknown as FeeInvoice[]);
    setLoading(false);
  }, [selectedChild]);

  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);

  // Group invoices by month
  const groupedInvoices = MONTH_ORDER.map((month) => ({
    month,
    invoices: invoices.filter((inv) => inv.month === month),
  })).filter((g) => g.invoices.length > 0);

  // Summary
  const summary = invoices.reduce(
    (acc, inv) => ({
      total: acc.total + inv.total_amount,
      paid: inv.is_paid ? acc.paid + inv.total_amount : acc.paid,
      unpaid: inv.is_paid ? acc.unpaid : acc.unpaid + inv.total_amount,
      count: acc.count + 1,
      paidCount: inv.is_paid ? acc.paidCount + 1 : acc.paidCount,
    }),
    { total: 0, paid: 0, unpaid: 0, count: 0, paidCount: 0 }
  );

  const payInvoice = async (inv: FeeInvoice) => {
    setPayingId(inv.id);
    try {
      // Mark invoice as paid
      const { error: invErr } = await supabase
        .from("fee_invoices")
        .update({ is_paid: true })
        .eq("id", inv.id);
      if (invErr) throw invErr;

      // Record payment
      const { error: payErr } = await supabase
        .from("payments")
        .insert({
          invoice_id: inv.id,
          student_id: inv.student_id,
          amount: inv.total_amount,
          payment_method: "cash",
          status: "completed",
          paid_at: new Date().toISOString(),
          receipt_number: `RCP-${Date.now()}`,
        });
      if (payErr) throw payErr;

      setSuccess(`Payment recorded for invoice ${inv.invoice_number || ""}`);
      fetchInvoices();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPayingId(null);
    }
  };

  const selectedChildInfo = children.find((c) => c.id === selectedChild);

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">Fee Details</h1>
          <p className="text-sm text-text-muted">View and pay fees for your children</p>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Child Selector */}
        {children.length > 1 && (
          <div className="card mb-6 p-4">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-text">Select Child:</label>
              <select
                value={selectedChild || ""}
                onChange={(e) => setSelectedChild(e.target.value)}
                className="input-field flex-1"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.profiles?.name} ({c.classes?.name || "No class"})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {children.length === 0 ? (
          <div className="card py-16 text-center">
            <DollarSign className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <p className="text-text-muted">No children linked yet. Go to Children page to link.</p>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            {invoices.length > 0 && (
              <div className="mb-6 grid gap-4 sm:grid-cols-4">
                {[
                  { label: "Total Due", value: summary.total, color: "text-blue-600", bg: "bg-blue-50" },
                  { label: "Paid", value: summary.paid, color: "text-emerald-600", bg: "bg-emerald-50" },
                  { label: "Remaining", value: summary.unpaid, color: "text-red-600", bg: "bg-red-50" },
                  {
                    label: "Collection Rate",
                    value: summary.total > 0 ? `${Math.round((summary.paid / summary.total) * 100)}%` : "0%",
                    color: "text-purple-600",
                    bg: "bg-purple-50",
                  },
                ].map((stat) => {
                  const Icon = stat.label === "Total Due" ? DollarSign : stat.label === "Paid" ? Check : stat.label === "Remaining" ? X : Calendar;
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
            )}

            {/* Student Name Header */}
            {selectedChildInfo && (
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <DollarSign className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h2 className="font-semibold text-text">{selectedChildInfo.profiles?.name}</h2>
                  <p className="text-sm text-text-muted">
                    {selectedChildInfo.classes?.name} — Roll: {selectedChildInfo.roll_number || "-"}
                  </p>
                </div>
              </div>
            )}

            {/* Monthly Grouped Invoices */}
            {loading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : groupedInvoices.length === 0 ? (
              <div className="card py-16 text-center">
                <DollarSign className="mx-auto mb-3 h-10 w-10 text-text-muted" />
                <p className="text-text-muted">No invoices found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {groupedInvoices.map((group) => {
                  const monthPaid = group.invoices.filter((i) => i.is_paid).length;
                  const monthTotal = group.invoices.length;
                  const isExpanded = expandedMonth === group.month;
                  return (
                    <div key={group.month} className="card overflow-hidden">
                      <button
                        onClick={() => setExpandedMonth(isExpanded ? null : group.month)}
                        className="flex w-full items-center justify-between px-4 py-3 transition-colors hover:bg-surface-muted"
                      >
                        <div className="flex items-center gap-3">
                          <Calendar className="h-5 w-5 text-text-muted" />
                          <span className="font-semibold text-text">{group.month}</span>
                          <span className="text-sm text-text-muted">
                            ({monthPaid}/{monthTotal} paid)
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-text">
                            Rs. {group.invoices.reduce((s, i) => s + i.total_amount, 0).toLocaleString()}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-text-muted" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-text-muted" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="border-t border-border">
                          {group.invoices.map((inv) => (
                            <div
                              key={inv.id}
                              className="flex items-center justify-between border-b border-border/50 px-4 py-3 last:border-0"
                            >
                              <div className="flex items-center gap-3">
                                <div className={`h-2 w-2 rounded-full ${inv.is_paid ? "bg-emerald-500" : "bg-red-500"}`} />
                                <div>
                                  <p className="text-sm font-medium text-text">
                                    {inv.fee_type ? inv.fee_type.charAt(0).toUpperCase() + inv.fee_type.slice(1) : "Fee"}
                                  </p>
                                  <p className="text-xs text-text-muted">
                                    {inv.invoice_number || "No invoice #"} • Due: {new Date(inv.due_date).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className={`text-sm font-semibold ${inv.is_paid ? "text-emerald-600" : "text-text"}`}>
                                  Rs. {inv.total_amount.toLocaleString()}
                                </span>
                                {!inv.is_paid ? (
                                  <button
                                    onClick={() => payInvoice(inv)}
                                    disabled={payingId === inv.id}
                                    className="btn-primary px-3 py-1.5 text-xs"
                                  >
                                    {payingId === inv.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Banknote className="h-3 w-3" />
                                    )}
                                    Pay Now
                                  </button>
                                ) : (
                                  <span className="badge-success text-xs">Paid</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
