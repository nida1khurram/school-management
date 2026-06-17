"use client";

import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import {
  Calendar, Loader2, Plus, X, BookOpen, Users, GraduationCap, Clock,
  Trash2,
} from "lucide-react";

interface ClassInfo { id: string; name: string; grade: string; section: string; }
interface ExamSchedule {
  exam_type: string;
  subject: string;
  exam_date: string;
  class_id: string;
  class_name: string;
  total_marks: number;
  student_count: number;
}

const EXAM_TYPES = ["Midterm", "Final", "Monthly Test", "Weekly Test", "Quiz", "Assignment"];
const SUBJECTS = ["Mathematics", "English", "Urdu", "Science", "Islamiat", "Social Studies", "Computer", "Physics", "Chemistry", "Biology", "Pakistan Studies"];

export default function AdminExams() {
  const supabase = createClient();
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [schedules, setSchedules] = useState<ExamSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form state
  const [formClass, setFormClass] = useState("");
  const [formExamType, setFormExamType] = useState("Monthly Test");
  const [formSubject, setFormSubject] = useState("Mathematics");
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formTotalMarks, setFormTotalMarks] = useState(100);

  const fetchClasses = async () => {
    const { data } = await supabase.from("classes").select("id, name, grade, section").order("name");
    if (data) setClasses(data);
  };

  const fetchSchedules = async () => {
    setLoading(true);
    // Get distinct exam schedules from marks table
    const { data: marks } = await supabase
      .from("marks")
      .select("exam_type, subject, exam_date, class_id, total_marks, classes!inner(name)")
      .order("exam_date", { ascending: false });

    if (!marks) { setLoading(false); return; }

    // Group by exam config
    const seen = new Set<string>();
    const unique: ExamSchedule[] = [];

    marks.forEach((m: any) => {
      const key = `${m.class_id}|${m.exam_type}|${m.subject}|${m.exam_date}|${m.total_marks}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push({
          exam_type: m.exam_type,
          subject: m.subject,
          exam_date: m.exam_date,
          class_id: m.class_id,
          class_name: m.classes?.name || "Unknown",
          total_marks: m.total_marks,
          student_count: 0,
        });
      }
    });

    // Get student count per class
    for (const sched of unique) {
      const { count } = await supabase
        .from("students")
        .select("*", { count: "exact", head: true })
        .eq("class_id", sched.class_id)
        .eq("is_active", true);
      sched.student_count = count || 0;
    }

    setSchedules(unique);
    setLoading(false);
  };

  useEffect(() => {
    fetchClasses();
    fetchSchedules();
  }, []);

  const scheduleExam = async () => {
    if (!formClass || !formDate) {
      setError("Please select class and date");
      return;
    }
    setSaving(true);
    setError("");

    // Check if exam already scheduled
    const exists = schedules.some(
      (s) => s.class_id === formClass && s.exam_type === formExamType &&
        s.subject === formSubject && s.exam_date === formDate
    );
    if (exists) {
      setError("This exam is already scheduled");
      setSaving(false);
      return;
    }

    // Get all active students in class
    const { data: students } = await supabase
      .from("students")
      .select("id")
      .eq("class_id", formClass)
      .eq("is_active", true);

    if (!students || students.length === 0) {
      setError("No active students in this class");
      setSaving(false);
      return;
    }

    // Create mark entries for all students
    const records = students.map((s) => ({
      student_id: s.id,
      class_id: formClass,
      subject: formSubject,
      exam_type: formExamType,
      total_marks: formTotalMarks,
      obtained_marks: 0,
      grade: "N/A",
      exam_date: formDate,
    }));

    const { error: err } = await supabase.from("marks").insert(records);
    if (err) {
      setError("Failed to schedule exam: " + err.message);
    } else {
      setSuccess(`Exam "${formExamType} - ${formSubject}" scheduled for ${students.length} students`);
      setTimeout(() => setSuccess(""), 3000);
      setShowModal(false);
      fetchSchedules();
    }
    setSaving(false);
  };

  const deleteExam = async (schedule: ExamSchedule) => {
    // Check if marks have already been entered for this exam
    const { data: existingMarks } = await supabase
      .from("marks")
      .select("obtained_marks")
      .eq("class_id", schedule.class_id)
      .eq("exam_type", schedule.exam_type)
      .eq("subject", schedule.subject)
      .eq("exam_date", schedule.exam_date)
      .gt("obtained_marks", 0)
      .limit(1);

    const hasMarks = existingMarks && existingMarks.length > 0;
    const msg = hasMarks
      ? `⚠️ WARNING: Marks have already been entered for this exam! Deleting will remove ALL student marks.\n\nDelete "${schedule.exam_type} - ${schedule.subject}" for ${schedule.class_name}?`
      : `Delete "${schedule.exam_type} - ${schedule.subject}" for ${schedule.class_name}?`;

    if (!confirm(msg)) return;
    setLoading(true);
    await supabase
      .from("marks")
      .delete()
      .eq("class_id", schedule.class_id)
      .eq("exam_type", schedule.exam_type)
      .eq("subject", schedule.subject)
      .eq("exam_date", schedule.exam_date);
    setSuccess("Exam schedule deleted");
    setTimeout(() => setSuccess(""), 3000);
    fetchSchedules();
  };

  const now = new Date();
  const upcoming = schedules.filter((s) => new Date(s.exam_date) >= now);
  const past = schedules.filter((s) => new Date(s.exam_date) < now);

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">Exam Schedule Management</h1>
            <p className="text-sm text-text-muted">Schedule and manage exams for all classes</p>
          </div>
          <button onClick={() => { setShowModal(true); setError(""); }} className="btn-primary">
            <Plus className="h-4 w-4" /> Schedule Exam
          </button>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Stats */}
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          {[
            { label: "Total Exams", value: schedules.length, icon: BookOpen, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Upcoming", value: upcoming.length, icon: Calendar, color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "Completed", value: past.length, icon: Clock, color: "text-purple-600", bg: "bg-purple-50" },
            { label: "Classes", value: classes.length, icon: Users, color: "text-amber-600", bg: "bg-amber-50" },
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

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : schedules.length === 0 ? (
          <div className="card py-16 text-center">
            <Calendar className="mx-auto mb-3 h-10 w-10 text-text-muted" />
            <p className="text-text-muted">No exams scheduled yet. Click "Schedule Exam" to start.</p>
          </div>
        ) : (
          <>
            {/* Upcoming Exams */}
            {upcoming.length > 0 && (
              <div className="mb-8">
                <h2 className="mb-4 text-lg font-semibold text-text">
                  <Calendar className="mr-2 inline h-5 w-5 text-emerald-500" />
                  Upcoming Exams ({upcoming.length})
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {upcoming.map((sched, idx) => (
                    <div key={idx} className="card-hover p-5">
                      <div className="mb-3 flex items-start justify-between">
                        <div className="rounded-lg bg-emerald-50 p-2">
                          <BookOpen className="h-5 w-5 text-emerald-600" />
                        </div>
                        <button
                          onClick={() => deleteExam(sched)}
                          className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <h3 className="mb-1 text-base font-semibold text-text">{sched.exam_type}</h3>
                      <p className="mb-3 text-sm text-text-muted">{sched.subject}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
                        <span className="flex items-center gap-1">
                          <GraduationCap className="h-3.5 w-3.5" /> {sched.class_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" /> {new Date(sched.exam_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" /> {sched.student_count} students
                        </span>
                        <span className="font-medium text-primary">Total: {sched.total_marks}</span>
                      </div>
                      {/* Days remaining */}
                      <div className="mt-3">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          {Math.ceil((new Date(sched.exam_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))} days away
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Past Exams */}
            {past.length > 0 && (
              <div>
                <h2 className="mb-4 text-lg font-semibold text-text">
                  <Clock className="mr-2 inline h-5 w-5 text-purple-500" />
                  Past Exams ({past.length})
                </h2>
                <div className="card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border bg-surface-muted">
                          <th className="px-4 py-3 font-medium text-text-muted">Exam Type</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Subject</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Class</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Date</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Total Marks</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Students</th>
                          <th className="px-4 py-3 font-medium text-text-muted">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {past.map((sched, idx) => (
                          <tr key={idx} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                            <td className="px-4 py-3"><span className="badge-info">{sched.exam_type}</span></td>
                            <td className="px-4 py-3 font-medium text-text">{sched.subject}</td>
                            <td className="px-4 py-3 text-text">{sched.class_name}</td>
                            <td className="px-4 py-3 text-text">{new Date(sched.exam_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 font-medium text-text">{sched.total_marks}</td>
                            <td className="px-4 py-3 text-text-muted">{sched.student_count}</td>
                            <td className="px-4 py-3">
                              <button onClick={() => deleteExam(sched)} className="btn-secondary px-2.5 py-1 text-xs text-red-600">
                                <Trash2 className="h-3 w-3" /> Delete
                              </button>
                            </td>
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

        {/* Schedule Exam Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-surface p-6 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-text">Schedule New Exam</h3>
                <button onClick={() => setShowModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-text">Class</label>
                  <select value={formClass} onChange={(e) => setFormClass(e.target.value)} className="input-field w-full">
                    <option value="">Select class</option>
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text">Exam Type</label>
                    <select value={formExamType} onChange={(e) => setFormExamType(e.target.value)} className="input-field w-full">
                      {EXAM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text">Subject</label>
                    <select value={formSubject} onChange={(e) => setFormSubject(e.target.value)} className="input-field w-full">
                      {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text">Date</label>
                    <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className="input-field w-full" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text">Total Marks</label>
                    <input type="number" value={formTotalMarks} onChange={(e) => setFormTotalMarks(parseInt(e.target.value) || 100)}
                      className="input-field w-full" min={1} />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={scheduleExam} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
                  Schedule Exam
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
