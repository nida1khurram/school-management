"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  BookOpen, Loader2, Plus, Edit3, Trash2, X, Calendar,
} from "lucide-react";

interface ClassInfo {
  id: string;
  name: string;
  grade: string;
  section: string;
}

interface Homework {
  id: string;
  title: string;
  subject: string;
  description: string | null;
  due_date: string | null;
  created_at: string;
  classes: { name: string } | null;
}

const SUBJECTS = ["Mathematics", "English", "Urdu", "Science", "Islamiat", "Social Studies", "Computer", "Physics", "Chemistry", "Biology", "Pakistan Studies"];

export default function TeacherHomework() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Homework | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ class_id: "", subject: "Mathematics", title: "", description: "", due_date: "" });

  // Fetch teacher's classes
  useEffect(() => {
    if (!profile?.id) return;
    supabase
      .from("classes")
      .select("id, name, grade, section")
      .eq("teacher_id", profile.id)
      .order("name")
      .then(({ data }) => {
        if (data) setClasses(data);
      });
  }, [profile?.id]);

  const fetchHomeworks = useCallback(async () => {
    if (!profile?.id) return;
    const { data } = await supabase
      .from("homework")
      .select("id, title, subject, description, due_date, created_at, classes(name)")
      .eq("teacher_id", profile.id)
      .order("created_at", { ascending: false });
    if (data) setHomeworks(data as unknown as Homework[]);
    setLoading(false);
  }, [profile?.id]);

  useEffect(() => { fetchHomeworks(); }, [fetchHomeworks]);

  const saveHomework = async () => {
    if (!form.title || !form.class_id) { setError("Title and class required"); return; }
    if (!profile?.id) return;
    setSaving(true); setError("");

    try {
      if (editing) {
        await supabase
          .from("homework")
          .update({
            class_id: form.class_id,
            subject: form.subject,
            title: form.title,
            description: form.description || null,
            due_date: form.due_date || null,
          })
          .eq("id", editing.id);
      } else {
        await supabase.from("homework").insert({
          teacher_id: profile.id,
          class_id: form.class_id,
          subject: form.subject,
          title: form.title,
          description: form.description || null,
          due_date: form.due_date || null,
        });
      }
      setShowModal(false);
      setEditing(null);
      fetchHomeworks();
      setSuccess(editing ? "Homework updated!" : "Homework created!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally { setSaving(false); }
  };

  const deleteHomework = async (id: string) => {
    if (!confirm("Delete this homework?")) return;
    await supabase.from("homework").delete().eq("id", id);
    fetchHomeworks();
  };

  const openAddModal = () => {
    setEditing(null);
    setForm({ class_id: classes[0]?.id || "", subject: "Mathematics", title: "", description: "", due_date: "" });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (hw: Homework) => {
    setEditing(hw);
    setForm({
      class_id: form.class_id, // Keep same class; user can change
      subject: hw.subject,
      title: hw.title,
      description: hw.description || "",
      due_date: hw.due_date ? new Date(hw.due_date).toISOString().split("T")[0] : "",
    });
    setError("");
    setShowModal(true);
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">Homework</h1>
            <p className="text-sm text-text-muted">Create and manage homework assignments</p>
          </div>
          <button onClick={openAddModal} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Homework
          </button>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : homeworks.length === 0 ? (
          <div className="card py-16 text-center">
            <BookOpen className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <h3 className="mb-1 text-lg font-semibold text-text">No Homework Yet</h3>
            <p className="mb-4 text-sm text-text-muted">Create your first homework assignment</p>
            <button onClick={openAddModal} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Homework
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {homeworks.map((hw) => (
              <div key={hw.id} className="card p-5">
                <div className="mb-3 flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                      <BookOpen className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-text">{hw.title}</h3>
                      <p className="text-xs text-text-muted">{hw.subject} • {hw.classes?.name || "All"}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditModal(hw)}
                      className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-primary">
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => deleteHomework(hw.id)}
                      className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-danger">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {hw.description && (
                  <p className="mb-3 text-sm text-text-muted line-clamp-3">{hw.description}</p>
                )}

                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    {hw.due_date
                      ? `Due: ${new Date(hw.due_date).toLocaleDateString()}`
                      : "No due date"}
                  </span>
                  <span className="ml-auto">
                    {new Date(hw.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-lg p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">
                  {editing ? "Edit Homework" : "Add Homework"}
                </h2>
                <button onClick={() => setShowModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="label">Class</label>
                  <select
                    value={form.class_id}
                    onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Subject</label>
                    <select
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="input-field"
                    >
                      {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Due Date</label>
                    <input
                      type="date"
                      value={form.due_date}
                      onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>
                <div>
                  <label className="label">Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="input-field"
                    placeholder="Homework title"
                  />
                </div>
                <div>
                  <label className="label">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="input-field min-h-[100px] resize-y"
                    placeholder="Describe the homework..."
                    rows={4}
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={saveHomework} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editing ? "Update" : "Create"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
