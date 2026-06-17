"use client";

import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  Plus, Search, Users, Edit3, Trash2, X, Loader2, UserPlus,
  GraduationCap, Phone, BookOpen, DollarSign,
} from "lucide-react";

interface Teacher {
  id: string;
  user_id: string | null;
  employee_id: string | null;
  qualification: string | null;
  subject: string | null;
  joining_date: string | null;
  salary: number | null;
  profiles: { name: string; email: string; phone: string } | null;
}

interface ClassAssignment {
  id: string;
  name: string;
  grade: string;
  section: string;
  teacher_id: string | null;
}

export default function TeacherManagement() {
  const supabase = createClient();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [assigningClass, setAssigningClass] = useState<string | null>(null);

  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmployeeId, setFormEmployeeId] = useState("");
  const [formQualification, setFormQualification] = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [formJoiningDate, setFormJoiningDate] = useState("");
  const [formSalary, setFormSalary] = useState("");

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("teachers")
      .select("*, profiles!inner(name, email, phone)")
      .order("created_at", { ascending: false });
    if (search) {
      query = query.or(
        `employee_id.ilike.%${search}%,profiles.name.ilike.%${search}%,subject.ilike.%${search}%`,
      );
    }
    const { data } = await query;
    if (data) setTeachers(data as unknown as Teacher[]);
    setLoading(false);
  }, [search]);

  const fetchClasses = useCallback(async () => {
    const { data } = await supabase
      .from("classes")
      .select("id, name, grade, section, teacher_id")
      .order("grade");
    if (data) setClasses(data);
  }, []);

  useEffect(() => { fetchTeachers(); fetchClasses(); }, []);

  const openAddModal = () => {
    setEditingTeacher(null);
    setFormName(""); setFormEmail(""); setFormPhone(""); setFormEmployeeId("");
    setFormQualification(""); setFormSubject(""); setFormJoiningDate(""); setFormSalary("");
    setError(""); setShowModal(true);
  };

  const openEditModal = (t: Teacher) => {
    setEditingTeacher(t);
    setFormName(t.profiles?.name || ""); setFormEmail(t.profiles?.email || "");
    setFormPhone(t.profiles?.phone || ""); setFormEmployeeId(t.employee_id || "");
    setFormQualification(t.qualification || ""); setFormSubject(t.subject || "");
    setFormJoiningDate(t.joining_date || ""); setFormSalary(t.salary?.toString() || "");
    setError(""); setShowModal(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) { setError("Name is required"); return; }
    setSaving(true); setError("");
    try {
      if (editingTeacher) {
        if (editingTeacher.user_id) {
          await supabase.from("profiles").update({
            name: formName, email: formEmail, phone: formPhone,
          }).eq("id", editingTeacher.user_id);
        }
        await supabase.from("teachers").update({
          employee_id: formEmployeeId || null, qualification: formQualification || null,
          subject: formSubject || null, joining_date: formJoiningDate || null,
          salary: formSalary ? parseFloat(formSalary) : null,
        }).eq("id", editingTeacher.id);
      } else {
        const email = formEmail || `teacher${Date.now()}@school.com`;
        const { data: a, error: ae } = await supabase.auth.signUp({
          email, password: "teacher123",
          options: { data: { name: formName, role: "teacher" } },
        });
        if (ae || !a?.user) throw new Error(ae?.message || "Failed to create user");
        let ie: any = null;
        for (let att = 0; att < 5; att++) {
          if (att > 0) await new Promise((r) => setTimeout(r, 800));
          const { error } = await supabase.from("teachers").insert({
            user_id: a.user.id, employee_id: formEmployeeId || null,
            qualification: formQualification || null, subject: formSubject || null,
            joining_date: formJoiningDate || null,
            salary: formSalary ? parseFloat(formSalary) : null,
          });
          ie = error; if (!ie) break;
        }
        if (ie) throw new Error("Failed to create teacher");
      }
      setShowModal(false); fetchTeachers();
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  };

  const removeTeacher = async (t: Teacher) => {
    if (!confirm(`Remove ${t.profiles?.name}?`)) return;
    await supabase.from("teachers").delete().eq("id", t.id);
    fetchTeachers();
  };

  const assignClassToTeacher = async (classId: string, teacherId: string | null) => {
    await supabase.from("classes").update({ teacher_id: teacherId }).eq("id", classId);
    fetchClasses(); setAssigningClass(null);
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">Teacher Management</h1>
            <p className="text-sm text-text-muted">{teachers.length} teacher{teachers.length !== 1 ? "s" : ""}</p>
          </div>
          <button onClick={openAddModal} className="btn-primary"><UserPlus className="h-4 w-4" /> Add Teacher</button>
        </div>

        <div className="card mb-6 p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input type="text" placeholder="Search by name, employee ID, or subject..." value={search}
              onChange={(e) => setSearch(e.target.value)} className="input-field pl-10" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <div className="col-span-full flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : teachers.length === 0 ? (
            <div className="col-span-full py-16 text-center">
              <Users className="mx-auto mb-3 h-10 w-10 text-text-muted" />
              <p className="text-text-muted">No teachers found</p>
              <button onClick={openAddModal} className="btn-primary mt-4"><Plus className="h-4 w-4" /> Add First Teacher</button>
            </div>
          ) : teachers.map((t) => (
            <div key={t.id} className="card-hover p-5">
              <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light">
                    <GraduationCap className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-text">{t.profiles?.name || "-"}</h3>
                    <p className="text-xs text-text-muted">{t.employee_id || "No ID"}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEditModal(t)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-primary" title="Edit"><Edit3 className="h-4 w-4" /></button>
                  <button onClick={() => removeTeacher(t)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-danger" title="Remove"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="space-y-1.5 text-sm">
                {t.subject && <div className="flex items-center gap-2 text-text-muted"><BookOpen className="h-4 w-4" /> {t.subject}</div>}
                {t.profiles?.email && <div className="text-text-muted truncate">{t.profiles.email}</div>}
                {t.profiles?.phone && <div className="flex items-center gap-2 text-text-muted"><Phone className="h-4 w-4" /> {t.profiles.phone}</div>}
                {t.qualification && <div className="text-text-muted">Qualification: {t.qualification}</div>}
                {t.joining_date && <div className="text-text-muted">Joined: {new Date(t.joining_date).toLocaleDateString()}</div>}
                {t.salary && <div className="flex items-center gap-2 text-text-muted"><DollarSign className="h-4 w-4" /> Rs. {t.salary.toLocaleString()}</div>}
              </div>

              <div className="mt-4 border-t border-border pt-3">
                <div className="mb-2 text-xs font-medium text-text-muted uppercase">Assigned Classes</div>
                {classes.filter((c) => c.teacher_id === t.user_id).length === 0
                  ? <p className="text-xs text-text-muted italic">No classes assigned</p>
                  : classes.filter((c) => c.teacher_id === t.user_id).map((c) => (
                      <span key={c.id} className="badge-info mr-1 mb-1 inline-block">{c.name}</span>
                    ))}
                <button onClick={() => setAssigningClass(assigningClass === t.id ? null : t.id)}
                  className="mt-1 block text-xs font-medium text-primary hover:text-primary-dark">
                  {assigningClass === t.id ? "Done" : "Assign Classes"}
                </button>
                {assigningClass === t.id && (
                  <div className="mt-2 max-h-32 space-y-1 overflow-y-auto">
                    {classes.map((c) => (
                      <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-surface-muted">
                        <input type="checkbox" checked={c.teacher_id === t.user_id}
                          onChange={() => assignClassToTeacher(c.id, c.teacher_id === t.user_id ? null : t.user_id)} />
                        {c.name} ({c.section})
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-lg p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">{editingTeacher ? "Edit Teacher" : "Add Teacher"}</h2>
                <button onClick={() => setShowModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"><X className="h-5 w-5" /></button>
              </div>
              {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
              <div className="space-y-4">
                <div><label className="label">Full Name *</label><input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} className="input-field" placeholder="Teacher name" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="label">Email</label><input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} className="input-field" placeholder="teacher@school.com" /></div>
                  <div><label className="label">Phone</label><input type="text" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="input-field" placeholder="03XX-XXXXXXX" /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="label">Employee ID</label><input type="text" value={formEmployeeId} onChange={(e) => setFormEmployeeId(e.target.value)} className="input-field" placeholder="TCH-001" /></div>
                  <div><label className="label">Qualification</label><input type="text" value={formQualification} onChange={(e) => setFormQualification(e.target.value)} className="input-field" placeholder="M.Sc., B.Ed" /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="label">Subject</label><input type="text" value={formSubject} onChange={(e) => setFormSubject(e.target.value)} className="input-field" placeholder="Mathematics" /></div>
                  <div><label className="label">Joining Date</label><input type="date" value={formJoiningDate} onChange={(e) => setFormJoiningDate(e.target.value)} className="input-field" /></div>
                </div>
                <div><label className="label">Salary (PKR)</label><input type="number" value={formSalary} onChange={(e) => setFormSalary(e.target.value)} className="input-field" placeholder="e.g. 50000" /></div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={handleSave} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingTeacher ? "Update" : "Add Teacher"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
