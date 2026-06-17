"use client";

import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  Plus, Search, Edit3, Trash2, X, Loader2, DollarSign, Check,
  ChevronLeft, ChevronRight, Receipt, Banknote, Percent,
} from "lucide-react";

interface FeeStructure {
  id: string; class_id: string | null; fee_type: string; amount: number;
  due_date: number; late_fee_per_day: number; academic_year: string; is_active: boolean;
  classes: { name: string; grade: string; section: string } | null;
}

interface FeeInvoice {
  id: string; invoice_number: string | null; student_id: string; fee_structure_id: string | null;
  fee_type: string | null; amount: number; late_fee: number; total_amount: number;
  due_date: string; month: string | null; academic_year: string | null; is_paid: boolean;
  students: { roll_number: string | null; class_id: string | null; profiles: { name: string } } | null;
  payments: { id: string; amount: number; payment_method: string; paid_at: string }[] | null;
}

interface ClassOption { id: string; name: string; grade: string; section: string; }
interface StudentOption { id: string; roll_number: string | null; profiles: { name: string } | null; }
interface StudentOverride { id: string; student_id: string; fee_type: string; amount: number; academic_year: string; reason: string | null; is_active: boolean; students: { profiles: { name: string } } | null; }

const FEE_TYPES = ["monthly", "admission", "annual", "exam", "transport", "other"];
const ITEMS_PER_PAGE = 10;

export default function FeeManagement() {
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<"structures" | "invoices" | "overrides">("structures");
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fee Structures state
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [structFilter, setStructFilter] = useState("");
  const [showStructModal, setShowStructModal] = useState(false);
  const [editingStruct, setEditingStruct] = useState<FeeStructure | null>(null);
  const [saving, setSaving] = useState(false);
  const [structForm, setStructForm] = useState({ class_id: "", fee_type: "monthly", amount: "", due_date: "10", late_fee: "0", academic_year: "2026", is_active: true });

  // Invoices state
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [invSearch, setInvSearch] = useState("");
  const [invClassFilter, setInvClassFilter] = useState("");
  const [invStatusFilter, setInvStatusFilter] = useState("all");
  const [invPage, setInvPage] = useState(1);
  const [invTotal, setInvTotal] = useState(0);
  const [showCollectModal, setShowCollectModal] = useState(false);
  const [collectForm, setCollectForm] = useState({ student_id: "", fee_type: "monthly", amount: "", due_date: "", month: new Date().toLocaleString("en", { month: "long" }) });

  // Overrides state
  const [overrides, setOverrides] = useState<StudentOverride[]>([]);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideForm, setOverrideForm] = useState({ student_id: "", fee_type: "monthly", amount: "", academic_year: "2026", reason: "" });

  const fetchClasses = useCallback(async () => {
    const { data } = await supabase.from("classes").select("id, name, grade, section").order("grade");
    if (data) setClasses(data);
  }, []);

  const fetchStudents = useCallback(async () => {
    const { data } = await supabase.from("students").select("id, roll_number, profiles!inner(name)");
    if (data) setStudents(data as unknown as StudentOption[]);
  }, []);

  const fetchStructures = useCallback(async () => {
    let q = supabase.from("fee_structures").select("*, classes(name, grade, section)").order("created_at", { ascending: false });
    if (structFilter) q = q.eq("class_id", structFilter);
    const { data } = await q;
    if (data) setStructures(data as FeeStructure[]);
  }, [structFilter]);

  const fetchInvoices = useCallback(async () => {
    let q = supabase.from("fee_invoices").select("*, students!inner(roll_number, class_id, profiles!inner(name)), payments(id, amount, payment_method, paid_at)", { count: "exact" });
    if (invSearch) q = q.or(`students.profiles.name.ilike.%${invSearch}%,invoice_number.ilike.%${invSearch}%`);
    if (invClassFilter) q = q.eq("students.class_id", invClassFilter);
    if (invStatusFilter === "paid") q = q.eq("is_paid", true);
    else if (invStatusFilter === "unpaid") q = q.eq("is_paid", false);
    const from = (invPage - 1) * ITEMS_PER_PAGE; const to = from + ITEMS_PER_PAGE - 1;
    const { data, count } = await q.order("created_at", { ascending: false }).range(from, to);
    if (data) setInvoices(data as unknown as FeeInvoice[]);
    if (count !== null) setInvTotal(count);
  }, [invSearch, invClassFilter, invStatusFilter, invPage]);

  const fetchOverrides = useCallback(async () => {
    const { data } = await supabase.from("student_fee_overrides").select("*, students!inner(roll_number, profiles!inner(name))").order("created_at", { ascending: false });
    if (data) setOverrides(data as unknown as StudentOverride[]);
  }, []);

  useEffect(() => { fetchClasses(); fetchStudents(); }, []);
  useEffect(() => { setLoading(true); fetchStructures(); setLoading(false); }, [fetchStructures]);
  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);
  useEffect(() => { fetchOverrides(); }, []);

  // Fee Structure CRUD
  const saveStructure = async () => {
    if (!structForm.amount) { setError("Amount required"); return; }
    setSaving(true); setError("");
    try {
      if (editingStruct) {
        await supabase.from("fee_structures").update({
          class_id: structForm.class_id || null, fee_type: structForm.fee_type, amount: parseFloat(structForm.amount),
          due_date: parseInt(structForm.due_date), late_fee_per_day: parseFloat(structForm.late_fee),
          academic_year: structForm.academic_year, is_active: structForm.is_active,
        }).eq("id", editingStruct.id);
      } else {
        await supabase.from("fee_structures").insert({
          class_id: structForm.class_id || null, fee_type: structForm.fee_type, amount: parseFloat(structForm.amount),
          due_date: parseInt(structForm.due_date), late_fee_per_day: parseFloat(structForm.late_fee),
          academic_year: structForm.academic_year, is_active: true,
        });
      }
      setShowStructModal(false); fetchStructures();
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  };

  const deleteStructure = async (id: string) => {
    if (!confirm("Delete this fee structure?")) return;
    await supabase.from("fee_structures").delete().eq("id", id);
    fetchStructures();
  };

  // Collect Fee (invoice + payment)
  const collectFee = async () => {
    if (!collectForm.student_id || !collectForm.amount || !collectForm.due_date) { setError("All fields required"); return; }
    setSaving(true); setError("");
    try {
      const invNum = `INV-${Date.now()}`;
      const amount = parseFloat(collectForm.amount);
      const { data: inv, error: ie } = await supabase.from("fee_invoices").insert({
        invoice_number: invNum, student_id: collectForm.student_id, fee_type: collectForm.fee_type,
        amount, late_fee: 0, total_amount: amount, due_date: collectForm.due_date,
        month: collectForm.month, academic_year: "2026", is_paid: true,
      }).select().single();
      if (ie || !inv) throw new Error(ie?.message || "Failed");
      await supabase.from("payments").insert({
        invoice_id: inv.id, student_id: collectForm.student_id, amount,
        payment_method: "cash", status: "completed", paid_at: new Date().toISOString(),
        receipt_number: `RCP-${Date.now()}`,
      });
      setSuccess(`Payment collected! Invoice: ${invNum}`);
      setShowCollectModal(false); fetchInvoices();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  };

  const markPaid = async (inv: FeeInvoice) => {
    await supabase.from("fee_invoices").update({ is_paid: true }).eq("id", inv.id);
    await supabase.from("payments").insert({
      invoice_id: inv.id, student_id: inv.student_id, amount: inv.total_amount,
      payment_method: "cash", status: "completed", paid_at: new Date().toISOString(),
      receipt_number: `RCP-${Date.now()}`,
    });
    fetchInvoices();
  };

  const deleteInvoice = async (id: string) => {
    if (!confirm("Delete this invoice?")) return;
    await supabase.from("payments").delete().eq("invoice_id", id);
    await supabase.from("fee_invoices").delete().eq("id", id);
    fetchInvoices();
  };

  // Overrides
  const saveOverride = async () => {
    if (!overrideForm.student_id || !overrideForm.amount) { setError("All fields required"); return; }
    setSaving(true); setError("");
    try {
      await supabase.from("student_fee_overrides").insert({
        student_id: overrideForm.student_id, fee_type: overrideForm.fee_type,
        amount: parseFloat(overrideForm.amount), academic_year: overrideForm.academic_year,
        reason: overrideForm.reason || null,
      });
      setShowOverrideModal(false); fetchOverrides();
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  };

  const invTotalPages = Math.ceil(invTotal / ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">Fee Management</h1>
          </div>
          <div className="flex gap-2">
            {activeTab === "structures" && (
              <button onClick={() => { setEditingStruct(null); setStructForm({ class_id: "", fee_type: "monthly", amount: "", due_date: "10", late_fee: "0", academic_year: "2026", is_active: true }); setError(""); setShowStructModal(true); }} className="btn-primary">
                <Plus className="h-4 w-4" /> Add Structure
              </button>
            )}
            {activeTab === "invoices" && (
              <button onClick={() => { setCollectForm({ student_id: "", fee_type: "monthly", amount: "", due_date: "", month: new Date().toLocaleString("en", { month: "long" }) }); setError(""); setShowCollectModal(true); }} className="btn-primary">
                <Banknote className="h-4 w-4" /> Collect Fee
              </button>
            )}
            {activeTab === "overrides" && (
              <button onClick={() => { setOverrideForm({ student_id: "", fee_type: "monthly", amount: "", academic_year: "2026", reason: "" }); setError(""); setShowOverrideModal(true); }} className="btn-primary">
                <Percent className="h-4 w-4" /> Add Discount
              </button>
            )}
          </div>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-lg border border-border bg-surface p-1">
          {(["structures", "invoices", "overrides"] as const).map((tab) => (
            <button key={tab} onClick={() => { setError(""); setSuccess(""); setActiveTab(tab); }}
              className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${activeTab === tab ? "bg-primary text-white shadow-sm" : "text-text-muted hover:text-text"}`}>
              {tab === "structures" ? "Fee Structures" : tab === "invoices" ? "Invoices" : "Discounts"}
            </button>
          ))}
        </div>

        {/* Tab: Fee Structures */}
        {activeTab === "structures" && (
          <div>
            <div className="card mb-6 p-4">
              <div className="flex gap-3">
                <select value={structFilter} onChange={(e) => setStructFilter(e.target.value)} className="input-field min-w-[200px]">
                  <option value="">All Classes</option>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div className="card overflow-hidden">
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : structures.length === 0 ? (
                <div className="py-16 text-center">
                  <DollarSign className="mx-auto mb-3 h-10 w-10 text-text-muted" />
                  <p className="text-text-muted">No fee structures yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b border-border bg-surface-muted">
                      <th className="px-4 py-3 font-medium text-text-muted">Class</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Fee Type</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Amount</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Due Date</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Late Fee/Day</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Year</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Actions</th>
                    </tr></thead>
                    <tbody>{structures.map((s) => (
                      <tr key={s.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                        <td className="px-4 py-3 text-text">{s.classes ? `${s.classes.name}` : "All Classes"}</td>
                        <td className="px-4 py-3"><span className="badge-info">{s.fee_type}</span></td>
                        <td className="px-4 py-3 font-semibold text-text">Rs. {s.amount.toLocaleString()}</td>
                        <td className="px-4 py-3 text-text">Day {s.due_date}</td>
                        <td className="px-4 py-3 text-text">Rs. {s.late_fee_per_day}</td>
                        <td className="px-4 py-3 text-text">{s.academic_year}</td>
                        <td className="px-4 py-3"><span className={s.is_active ? "badge-success" : "badge-danger"}>{s.is_active ? "Active" : "Inactive"}</span></td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button onClick={() => { setEditingStruct(s); setStructForm({ class_id: s.class_id || "", fee_type: s.fee_type, amount: s.amount.toString(), due_date: s.due_date.toString(), late_fee: s.late_fee_per_day.toString(), academic_year: s.academic_year, is_active: s.is_active }); setError(""); setShowStructModal(true); }}
                              className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-primary"><Edit3 className="h-4 w-4" /></button>
                            <button onClick={() => deleteStructure(s.id)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab: Invoices */}
        {activeTab === "invoices" && (
          <div>
            <div className="card mb-6 p-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input type="text" placeholder="Search by student or invoice..." value={invSearch}
                    onChange={(e) => { setInvSearch(e.target.value); setInvPage(1); }} className="input-field pl-10" />
                </div>
                <select value={invClassFilter} onChange={(e) => { setInvClassFilter(e.target.value); setInvPage(1); }} className="input-field min-w-[150px]">
                  <option value="">All Classes</option>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select value={invStatusFilter} onChange={(e) => { setInvStatusFilter(e.target.value); setInvPage(1); }} className="input-field min-w-[130px]">
                  <option value="all">All Status</option>
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>
            </div>
            <div className="card overflow-hidden">
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : invoices.length === 0 ? (
                <div className="py-16 text-center">
                  <Receipt className="mx-auto mb-3 h-10 w-10 text-text-muted" />
                  <p className="text-text-muted">No invoices yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b border-border bg-surface-muted">
                      <th className="px-4 py-3 font-medium text-text-muted">Invoice #</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Student</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Type</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Amount</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Due Date</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Month</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Actions</th>
                    </tr></thead>
                    <tbody>{invoices.map((inv) => (
                      <tr key={inv.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                        <td className="px-4 py-3 font-medium text-text">{inv.invoice_number || "-"}</td>
                        <td className="px-4 py-3 text-text">{inv.students?.profiles?.name || "-"}</td>
                        <td className="px-4 py-3"><span className="badge-info">{inv.fee_type || "N/A"}</span></td>
                        <td className="px-4 py-3 font-semibold text-text">Rs. {inv.total_amount.toLocaleString()}</td>
                        <td className="px-4 py-3 text-text">{new Date(inv.due_date).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-text">{inv.month || "-"}</td>
                        <td className="px-4 py-3"><span className={inv.is_paid ? "badge-success" : "badge-danger"}>{inv.is_paid ? "Paid" : "Unpaid"}</span></td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            {!inv.is_paid && (
                              <button onClick={() => markPaid(inv)} className="rounded-lg p-1.5 text-secondary hover:bg-surface-muted" title="Mark Paid">
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                            <button onClick={() => deleteInvoice(inv.id)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-danger" title="Delete">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
              {invTotalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border px-4 py-3">
                  <p className="text-sm text-text-muted">Page {invPage} of {invTotalPages}</p>
                  <div className="flex gap-2">
                    <button onClick={() => setInvPage((p) => Math.max(1, p - 1))} disabled={invPage === 1}
                      className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
                    <button onClick={() => setInvPage((p) => Math.min(invTotalPages, p + 1))} disabled={invPage === invTotalPages}
                      className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab: Overrides */}
        {activeTab === "overrides" && (
          <div className="card overflow-hidden">
            {loading ? (
              <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : overrides.length === 0 ? (
              <div className="py-16 text-center">
                <Percent className="mx-auto mb-3 h-10 w-10 text-text-muted" />
                <p className="text-text-muted">No student discounts yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b border-border bg-surface-muted">
                    <th className="px-4 py-3 font-medium text-text-muted">Student</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Fee Type</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Amount</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Year</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Reason</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                  </tr></thead>
                  <tbody>{overrides.map((o) => (
                    <tr key={o.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                      <td className="px-4 py-3 text-text">{o.students?.profiles?.name || "-"}</td>
                      <td className="px-4 py-3"><span className="badge-info">{o.fee_type}</span></td>
                      <td className="px-4 py-3 font-semibold text-text">Rs. {o.amount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-text">{o.academic_year}</td>
                      <td className="px-4 py-3 text-text">{o.reason || "-"}</td>
                      <td className="px-4 py-3"><span className={o.is_active ? "badge-success" : "badge-danger"}>{o.is_active ? "Active" : "Inactive"}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Fee Structure Modal */}
        {showStructModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-md p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">{editingStruct ? "Edit Structure" : "Add Fee Structure"}</h2>
                <button onClick={() => setShowStructModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"><X className="h-5 w-5" /></button>
              </div>
              <div className="space-y-4">
                <div><label className="label">Class (leave empty for school-wide)</label>
                  <select value={structForm.class_id} onChange={(e) => setStructForm({ ...structForm, class_id: e.target.value })} className="input-field">
                    <option value="">All Classes (School-wide)</option>
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select></div>
                <div><label className="label">Fee Type</label>
                  <select value={structForm.fee_type} onChange={(e) => setStructForm({ ...structForm, fee_type: e.target.value })} className="input-field">
                    {FEE_TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                  </select></div>
                <div><label className="label">Amount (PKR)</label>
                  <input type="number" value={structForm.amount} onChange={(e) => setStructForm({ ...structForm, amount: e.target.value })} className="input-field" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="label">Due Day of Month</label>
                    <input type="number" min="1" max="28" value={structForm.due_date} onChange={(e) => setStructForm({ ...structForm, due_date: e.target.value })} className="input-field" /></div>
                  <div><label className="label">Late Fee/Day</label>
                    <input type="number" value={structForm.late_fee} onChange={(e) => setStructForm({ ...structForm, late_fee: e.target.value })} className="input-field" /></div>
                </div>
                <div><label className="label">Academic Year</label>
                  <input type="text" value={structForm.academic_year} onChange={(e) => setStructForm({ ...structForm, academic_year: e.target.value })} className="input-field" /></div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowStructModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={saveStructure} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {editingStruct ? "Update" : "Add"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Collect Fee Modal */}
        {showCollectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-md p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">Collect Fee</h2>
                <button onClick={() => setShowCollectModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"><X className="h-5 w-5" /></button>
              </div>
              <div className="space-y-4">
                <div><label className="label">Student</label>
                  <select value={collectForm.student_id} onChange={(e) => setCollectForm({ ...collectForm, student_id: e.target.value })} className="input-field">
                    <option value="">Select student</option>
                    {students.map((s) => <option key={s.id} value={s.id}>{s.profiles?.name} ({s.roll_number || "no roll"})</option>)}
                  </select></div>
                <div><label className="label">Fee Type</label>
                  <select value={collectForm.fee_type} onChange={(e) => setCollectForm({ ...collectForm, fee_type: e.target.value })} className="input-field">
                    {FEE_TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                  </select></div>
                <div><label className="label">Amount (PKR)</label>
                  <input type="number" value={collectForm.amount} onChange={(e) => setCollectForm({ ...collectForm, amount: e.target.value })} className="input-field" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="label">Due Date</label>
                    <input type="date" value={collectForm.due_date} onChange={(e) => setCollectForm({ ...collectForm, due_date: e.target.value })} className="input-field" /></div>
                  <div><label className="label">Month</label>
                    <select value={collectForm.month} onChange={(e) => setCollectForm({ ...collectForm, month: e.target.value })} className="input-field">
                      {["January","February","March","April","May","June","July","August","September","October","November","December"].map((m) => <option key={m} value={m}>{m}</option>)}
                    </select></div>
                </div>
                <p className="text-xs text-text-muted">Payment method: Cash (collected at school office)</p>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowCollectModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={collectFee} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Collect Payment
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Override Modal */}
        {showOverrideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-md p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">Add Student Discount</h2>
                <button onClick={() => setShowOverrideModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"><X className="h-5 w-5" /></button>
              </div>
              <div className="space-y-4">
                <div><label className="label">Student</label>
                  <select value={overrideForm.student_id} onChange={(e) => setOverrideForm({ ...overrideForm, student_id: e.target.value })} className="input-field">
                    <option value="">Select student</option>
                    {students.map((s) => <option key={s.id} value={s.id}>{s.profiles?.name}</option>)}
                  </select></div>
                <div><label className="label">Fee Type</label>
                  <select value={overrideForm.fee_type} onChange={(e) => setOverrideForm({ ...overrideForm, fee_type: e.target.value })} className="input-field">
                    {FEE_TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                  </select></div>
                <div><label className="label">Override Amount (PKR)</label>
                  <input type="number" value={overrideForm.amount} onChange={(e) => setOverrideForm({ ...overrideForm, amount: e.target.value })} className="input-field" /></div>
                <div><label className="label">Reason</label>
                  <input type="text" value={overrideForm.reason} onChange={(e) => setOverrideForm({ ...overrideForm, reason: e.target.value })} className="input-field" placeholder="e.g. Sibling discount" /></div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowOverrideModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={saveOverride} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Add Discount
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
