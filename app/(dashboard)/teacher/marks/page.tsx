"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  GraduationCap, Loader2, Check, X,
} from "lucide-react";

interface ClassInfo {
  id: string;
  name: string;
  grade: string;
  section: string;
}

interface Student {
  id: string;
  roll_number: string | null;
  profiles: { name: string } | null;
}

interface MarkRecord {
  id?: string;
  student_id: string;
  obtained_marks: number;
  grade?: string;
}

const EXAM_TYPES = ["Midterm", "Final", "Monthly Test", "Weekly Test", "Quiz", "Assignment"];
const SUBJECTS = ["Mathematics", "English", "Urdu", "Science", "Islamiat", "Social Studies", "Computer", "Physics", "Chemistry", "Biology", "Pakistan Studies"];

function calculateGrade(obtained: number, total: number): string {
  if (total === 0) return "N/A";
  const pct = (obtained / total) * 100;
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
}

export default function TeacherMarks() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [marks, setMarks] = useState<Record<string, MarkRecord>>({});
  const [examType, setExamType] = useState("Midterm");
  const [subject, setSubject] = useState("Mathematics");
  const [totalMarks, setTotalMarks] = useState(100);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch teacher's classes
  useEffect(() => {
    if (!profile?.id) return;
    supabase
      .from("classes")
      .select("id, name, grade, section")
      .eq("teacher_id", profile.id)
      .order("name")
      .then(({ data }) => {
        if (data) {
          setClasses(data);
          if (data.length === 1) setSelectedClass(data[0].id);
        }
      });
  }, [profile?.id]);

  // Fetch students
  const fetchStudents = useCallback(async () => {
    if (!selectedClass) return;
    setLoading(true);
    const { data: studentData } = await supabase
      .from("students")
      .select("id, roll_number, profiles!inner(name)")
      .eq("class_id", selectedClass)
      .eq("is_active", true)
      .order("roll_number");

    if (studentData) {
      setStudents(studentData as unknown as Student[]);
    }

    // Check existing marks for this exam
    const { data: existingMarks } = await supabase
      .from("marks")
      .select("student_id, obtained_marks, grade, id")
      .eq("class_id", selectedClass)
      .eq("exam_type", examType)
      .eq("subject", subject);

    const markMap: Record<string, MarkRecord> = {};
    if (existingMarks) {
      existingMarks.forEach((m) => {
        markMap[m.student_id] = { id: m.id, student_id: m.student_id, obtained_marks: m.obtained_marks, grade: m.grade };
      });
    }
    setMarks(markMap);
    setLoading(false);
  }, [selectedClass, examType, subject]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const setMarksForStudent = (studentId: string, value: string) => {
    const obtained = parseInt(value) || 0;
    const clamped = Math.min(Math.max(obtained, 0), totalMarks);
    const grade = calculateGrade(clamped, totalMarks);
    setMarks((prev) => ({
      ...prev,
      [studentId]: { student_id: studentId, obtained_marks: clamped, grade },
    }));
  };

  const saveMarks = async () => {
    if (!selectedClass || !profile?.id) return;
    setSaving(true); setError("");

    // Delete existing marks for this exam configuration
    await supabase
      .from("marks")
      .delete()
      .eq("class_id", selectedClass)
      .eq("exam_type", examType)
      .eq("subject", subject);

    // Insert new marks
    const records = Object.values(marks).map((m) => ({
      student_id: m.student_id,
      class_id: selectedClass,
      subject,
      exam_type: examType,
      total_marks: totalMarks,
      obtained_marks: m.obtained_marks,
      grade: m.grade || calculateGrade(m.obtained_marks, totalMarks),
      teacher_id: profile.id,
    }));

    if (records.length === 0) {
      setError("No marks to save");
      setSaving(false);
      return;
    }

    const { error: err } = await supabase.from("marks").insert(records);
    if (err) {
      setError("Failed to save marks");
    } else {
      setSuccess(`Marks saved for ${records.length} students`);
      setTimeout(() => setSuccess(""), 3000);
    }
    setSaving(false);
  };

  const marksEntered = Object.keys(marks).length;

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">Marks Entry</h1>
          <p className="text-sm text-text-muted">Record exam marks with auto-grade calculation</p>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Controls */}
        <div className="card mb-6 p-4">
          <div className="flex flex-wrap gap-3">
            <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} className="input-field min-w-[180px]">
              <option value="">Select class</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={examType} onChange={(e) => setExamType(e.target.value)} className="input-field min-w-[150px]">
              {EXAM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="input-field min-w-[170px]">
              {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="flex items-center gap-2">
              <label className="text-sm text-text-muted">Total:</label>
              <input type="number" value={totalMarks} onChange={(e) => setTotalMarks(parseInt(e.target.value) || 100)}
                className="input-field w-20" min={1} />
            </div>
            <button onClick={fetchStudents} className="btn-primary ml-auto">
              <GraduationCap className="h-4 w-4" /> Load
            </button>
          </div>
        </div>

        {!selectedClass ? (
          <div className="card py-16 text-center">
            <GraduationCap className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <p className="text-text-muted">Select a class to enter marks</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : students.length === 0 ? (
          <div className="card py-16 text-center">
            <GraduationCap className="mx-auto mb-3 h-10 w-10 text-text-muted" />
            <p className="text-text-muted">No students in this class</p>
          </div>
        ) : (
          <>
            {/* Summary */}
            <div className="mb-4 grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-blue-50 p-3 text-center">
                <p className="text-lg font-bold text-blue-600">{students.length}</p>
                <p className="text-xs text-blue-600">Total Students</p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-3 text-center">
                <p className="text-lg font-bold text-emerald-600">{marksEntered}</p>
                <p className="text-xs text-emerald-600">Marks Entered</p>
              </div>
              <div className="rounded-lg bg-amber-50 p-3 text-center">
                <p className="text-lg font-bold text-amber-600">{students.length - marksEntered}</p>
                <p className="text-xs text-amber-600">Pending</p>
              </div>
            </div>

            {/* Marks Entry Table */}
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted">
                      <th className="px-4 py-3 font-medium text-text-muted">#</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Name</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Roll</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Obtained / {totalMarks}</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Grade</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, idx) => {
                      const mark = marks[student.id];
                      return (
                        <tr key={student.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                          <td className="px-4 py-3 text-text-muted">{idx + 1}</td>
                          <td className="px-4 py-3 font-medium text-text">{student.profiles?.name || "Unknown"}</td>
                          <td className="px-4 py-3 text-text">{student.roll_number || "-"}</td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min={0}
                              max={totalMarks}
                              value={mark?.obtained_marks ?? ""}
                              onChange={(e) => setMarksForStudent(student.id, e.target.value)}
                              className="input-field w-24 text-center"
                              placeholder="Marks"
                            />
                          </td>
                          <td className="px-4 py-3">
                            {mark?.grade ? (
                              <span className={`font-bold ${
                                mark.grade === "A+" || mark.grade === "A" ? "text-emerald-600" :
                                mark.grade === "B" || mark.grade === "C" ? "text-amber-600" :
                                "text-red-600"
                              }`}>
                                {mark.grade}
                              </span>
                            ) : (
                              <span className="text-text-muted">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {mark ? (
                              <Check className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <X className="h-4 w-4 text-red-300" />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 flex justify-between items-center">
              <p className="text-sm text-text-muted">
                {marksEntered}/{students.length} marks entered
              </p>
              <button onClick={saveMarks} disabled={saving || marksEntered === 0} className="btn-primary">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <GraduationCap className="h-4 w-4" />}
                Save Marks
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
