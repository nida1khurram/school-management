"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import { exportCsv } from "@/lib/export-csv";
import {
  Plus,
  Search,
  Users,
  Edit3,
  Trash2,
  Copy,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  UserPlus,
  Download,
} from "lucide-react";

interface Student {
  id: string;
  user_id: string | null;
  roll_number: string | null;
  admission_number: string | null;
  link_code: string | null;
  class_id: string | null;
  parent_id: string | null;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  is_active: boolean;
  created_at: string;
  profiles: { name: string; email: string } | null;
  classes: { name: string; grade: string; section: string } | null;
}

interface ClassOption {
  id: string;
  name: string;
  grade: string;
  section: string;
}

const ITEMS_PER_PAGE = 10;

export default function StudentManagement() {
  const { profile } = useAuth();
  const supabase = createClient();

  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Form state
  const [formName, setFormName] = useState("");
  const [formRollNumber, setFormRollNumber] = useState("");
  const [formAdmissionNumber, setFormAdmissionNumber] = useState("");
  const [formClassId, setFormClassId] = useState("");
  const [formGender, setFormGender] = useState("");
  const [formDOB, setFormDOB] = useState("");

  const fetchClasses = useCallback(async () => {
    const { data } = await supabase
      .from("classes")
      .select("id, name, grade, section")
      .order("grade");
    if (data) setClasses(data);
  }, []);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("students")
      .select("*, profiles!inner(name, email), classes(name, grade, section)", {
        count: "exact",
      });

    if (search) {
      query = query.or(
        `roll_number.ilike.%${search}%,admission_number.ilike.%${search}%,profiles.name.ilike.%${search}%`,
      );
    }
    if (classFilter) {
      query = query.eq("class_id", classFilter);
    }
    if (statusFilter === "active") {
      query = query.eq("is_active", true);
    } else if (statusFilter === "inactive") {
      query = query.eq("is_active", false);
    }

    const from = (page - 1) * ITEMS_PER_PAGE;
    const to = from + ITEMS_PER_PAGE - 1;

    const { data, count } = await query
      .order("created_at", { ascending: false })
      .range(from, to);

    if (data) setStudents(data as unknown as Student[]);
    if (count !== null) setTotalCount(count);
    setLoading(false);
  }, [search, classFilter, statusFilter, page]);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const openAddModal = () => {
    setEditingStudent(null);
    setFormName("");
    setFormRollNumber("");
    setFormAdmissionNumber("");
    setFormClassId("");
    setFormGender("");
    setFormDOB("");
    setError("");
    setShowModal(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormName(student.profiles?.name || "");
    setFormRollNumber(student.roll_number || "");
    setFormAdmissionNumber(student.admission_number || "");
    setFormClassId(student.class_id || "");
    setFormGender(student.gender || "");
    setFormDOB(student.date_of_birth || "");
    setError("");
    setShowModal(true);
  };

  const generateLinkCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      setError("Student name is required");
      return;
    }
    setSaving(true);
    setError("");

    try {
      if (editingStudent) {
        // Update profile using student's user_id
        if (editingStudent.user_id) {
          const { error: profileError } = await supabase
            .from("profiles")
            .update({ name: formName })
            .eq("id", editingStudent.user_id);
          if (profileError) throw profileError;
        }

        // Update student record
        const { error: studentError } = await supabase
          .from("students")
          .update({
            roll_number: formRollNumber || null,
            admission_number: formAdmissionNumber || null,
            class_id: formClassId || null,
            gender: formGender || null,
            date_of_birth: formDOB || null,
          })
          .eq("id", editingStudent.id);

        if (studentError) throw studentError;
      } else {
        // Create student user via signUp (works with anon key)
        const email = `student${Date.now()}@school.com`;
        const { data: authData, error: authError } =
          await supabase.auth.signUp({
            email,
            password: "student123",
            options: {
              data: { name: formName, role: "student" },
            },
          });

        if (authError) throw authError;
        if (!authData.user) throw new Error("Failed to create user");

        // Create student record with retry for trigger delay (up to 4s)
        let insertError: any = null;
        for (let attempt = 0; attempt < 5; attempt++) {
          if (attempt > 0) await new Promise((r) => setTimeout(r, 800));
          const { error } = await supabase.from("students").insert({
            user_id: authData.user.id,
            roll_number: formRollNumber || null,
            admission_number: formAdmissionNumber || null,
            link_code: generateLinkCode(),
            class_id: formClassId || null,
            gender: formGender || null,
            date_of_birth: formDOB || null,
            is_active: true,
          });
          insertError = error;
          if (!insertError) break;
        }
        if (insertError) throw new Error("Failed to create student after retries");
      }

      setShowModal(false);
      fetchStudents();
    } catch (err: any) {
      setError(err.message || "Failed to save student");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (student: Student) => {
    const { error } = await supabase
      .from("students")
      .update({ is_active: !student.is_active })
      .eq("id", student.id);

    if (!error) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === student.id ? { ...s, is_active: !s.is_active } : s,
        ),
      );
    }
  };

  const copyLinkCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  const exportStudentsCsv = () => {
    exportCsv(
      students.map((s) => ({
        name: s.profiles?.name || "",
        roll_number: s.roll_number || "",
        admission_number: s.admission_number || "",
        class: s.classes ? `${s.classes.name} (${s.classes.section})` : "",
        gender: s.gender || "",
        link_code: s.link_code || "",
        status: s.is_active ? "Active" : "Inactive",
        date_of_birth: s.date_of_birth || "",
      })),
      [
        { header: "Name", key: "name" },
        { header: "Roll Number", key: "roll_number" },
        { header: "Admission Number", key: "admission_number" },
        { header: "Class", key: "class" },
        { header: "Gender", key: "gender" },
        { header: "Link Code", key: "link_code" },
        { header: "Status", key: "status" },
        { header: "Date of Birth", key: "date_of_birth" },
      ],
      "students"
    );
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">Student Management</h1>
            <p className="text-sm text-text-muted">
              {totalCount} student{totalCount !== 1 ? "s" : ""} enrolled
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={exportStudentsCsv} disabled={students.length === 0} className="btn-secondary">
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button onClick={openAddModal} className="btn-primary">
              <UserPlus className="h-4 w-4" />
              Add Student
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb-6 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input type="text" placeholder="Search by name, roll number, or admission number..."
                value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="input-field pl-10" />
            </div>
            <select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1); }}
              className="input-field min-w-[160px]">
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="input-field min-w-[130px]">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="all">All</option>
            </select>
          </div>
        </div>

        {/* Student List */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : students.length === 0 ? (
            <div className="py-16 text-center">
              <Users className="mx-auto mb-3 h-10 w-10 text-text-muted" />
              <p className="text-text-muted">No students found</p>
              <button onClick={openAddModal} className="btn-primary mt-4">
                <Plus className="h-4 w-4" /> Add First Student
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-muted">
                    <th className="px-4 py-3 font-medium text-text-muted">Name</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Roll No.</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Class</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Gender</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Link Code</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-text">{student.profiles?.name || "-"}</div>
                        {student.admission_number && (
                          <div className="text-xs text-text-muted">Adm: {student.admission_number}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-text">{student.roll_number || "-"}</td>
                      <td className="px-4 py-3 text-text">
                        {student.classes ? `${student.classes.name} (${student.classes.section})` : "-"}
                      </td>
                      <td className="px-4 py-3 text-text">{student.gender || "-"}</td>
                      <td className="px-4 py-3">
                        {student.link_code ? (
                          <button onClick={() => copyLinkCode(student.link_code!, student.id)}
                            className="inline-flex items-center gap-1.5 rounded-md bg-primary-light px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-blue-200">
                            {copiedId === student.id ? (
                              <><Check className="h-3 w-3" /> Copied!</>
                            ) : (
                              <><Copy className="h-3 w-3" /> {student.link_code}</>
                            )}
                          </button>
                        ) : <span className="text-text-muted">-</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={student.is_active ? "badge-success" : "badge-danger"}>
                          {student.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEditModal(student)}
                            className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-muted hover:text-primary" title="Edit">
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button onClick={() => toggleActive(student)}
                            className={`rounded-lg p-1.5 transition-colors hover:bg-surface-muted ${
                              student.is_active ? "text-amber-600 hover:text-amber-700" : "text-secondary hover:text-secondary-dark"
                            }`}
                            title={student.is_active ? "Deactivate" : "Activate"}>
                            {student.is_active ? <Trash2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <p className="text-sm text-text-muted">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                  className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-lg p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">{editingStudent ? "Edit Student" : "Add New Student"}</h2>
                <button onClick={() => setShowModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

              <div className="space-y-4">
                <div>
                  <label className="label">Full Name *</label>
                  <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)}
                    className="input-field" placeholder="Student's full name" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Roll Number</label>
                    <input type="text" value={formRollNumber} onChange={(e) => setFormRollNumber(e.target.value)}
                      className="input-field" placeholder="e.g. 2024-001" />
                  </div>
                  <div>
                    <label className="label">Admission Number</label>
                    <input type="text" value={formAdmissionNumber} onChange={(e) => setFormAdmissionNumber(e.target.value)}
                      className="input-field" placeholder="Auto-generated" />
                  </div>
                </div>
                <div>
                  <label className="label">Class</label>
                  <select value={formClassId} onChange={(e) => setFormClassId(e.target.value)} className="input-field">
                    <option value="">Select Class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.grade} - {c.section})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Gender</label>
                    <select value={formGender} onChange={(e) => setFormGender(e.target.value)} className="input-field">
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Date of Birth</label>
                    <input type="date" value={formDOB} onChange={(e) => setFormDOB(e.target.value)} className="input-field" />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={handleSave} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingStudent ? "Update Student" : "Add Student"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
