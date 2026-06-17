"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  ClipboardCheck, Loader2, Check, X, AlertCircle,
  Users,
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

interface AttendanceRecord {
  student_id: string;
  status: string;
}

export default function TeacherAttendance() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [existingAttendance, setExistingAttendance] = useState<Record<string, string>>({});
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

  // Fetch students and existing attendance
  const fetchData = useCallback(async () => {
    if (!selectedClass || !date) return;
    setLoading(true);

    // Get students in class
    const { data: studentData } = await supabase
      .from("students")
      .select("id, roll_number, profiles!inner(name)")
      .eq("class_id", selectedClass)
      .eq("is_active", true)
      .order("roll_number");

    if (studentData) {
      setStudents(studentData as unknown as Student[]);
    }

    // Get existing attendance for this date
    const { data: attendanceData } = await supabase
      .from("attendance")
      .select("student_id, status")
      .eq("class_id", selectedClass)
      .eq("date", date);

    const existing: Record<string, string> = {};
    if (attendanceData) {
      attendanceData.forEach((a) => { existing[a.student_id] = a.status; });
    }
    setExistingAttendance(existing);
    setAttendance({});

    setLoading(false);
  }, [selectedClass, date]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const setStatus = (studentId: string, status: string) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const getStatus = (studentId: string) => {
    return attendance[studentId] || existingAttendance[studentId] || "";
  };

  const markAll = (status: string) => {
    const newAttendance: Record<string, string> = {};
    students.forEach((s) => { newAttendance[s.id] = status; });
    setAttendance((prev) => ({ ...prev, ...newAttendance }));
  };

  const saveAttendance = async () => {
    if (!selectedClass || !profile?.id) return;
    setSaving(true); setError("");

    const records = students.map((s) => ({
      student_id: s.id,
      class_id: selectedClass,
      date,
      status: getStatus(s.id) || "present",
      marked_by: profile.id,
    }));

    // Delete existing attendance for this date & class
    await supabase.from("attendance").delete().eq("class_id", selectedClass).eq("date", date);

    // Insert new records
    const { error: err } = await supabase.from("attendance").insert(records);
    if (err) {
      setError("Failed to save attendance");
    } else {
      setSuccess(`Attendance saved for ${records.length} students`);
      setAttendance({});
      fetchData();
      setTimeout(() => setSuccess(""), 3000);
    }
    setSaving(false);
  };

  const statusCounts = (status: string) =>
    students.filter((s) => getStatus(s.id) === status).length;

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">Mark Attendance</h1>
          <p className="text-sm text-text-muted">Record daily attendance for your classes</p>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Controls */}
        <div className="card mb-6 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="input-field min-w-[200px]"
            >
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-field w-auto"
            />
            {students.length > 0 && (
              <div className="flex gap-1 ml-auto">
                <button onClick={() => markAll("present")} className="btn-secondary px-3 py-1.5 text-xs text-emerald-600">
                  <Check className="h-3 w-3" /> All Present
                </button>
                <button onClick={() => markAll("absent")} className="btn-secondary px-3 py-1.5 text-xs text-red-600">
                  <X className="h-3 w-3" /> All Absent
                </button>
                <button onClick={() => markAll("leave")} className="btn-secondary px-3 py-1.5 text-xs text-amber-600">
                  <AlertCircle className="h-3 w-3" /> All Leave
                </button>
              </div>
            )}
          </div>
        </div>

        {!selectedClass ? (
          <div className="card py-16 text-center">
            <ClipboardCheck className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <p className="text-text-muted">Select a class to mark attendance</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : students.length === 0 ? (
          <div className="card py-16 text-center">
            <Users className="mx-auto mb-3 h-10 w-10 text-text-muted" />
            <p className="text-text-muted">No active students in this class</p>
          </div>
        ) : (
          <>
            {/* Summary */}
            <div className="mb-4 grid grid-cols-4 gap-3">
              {[
                { status: "present", label: "Present", color: "text-emerald-600", bg: "bg-emerald-50" },
                { status: "absent", label: "Absent", color: "text-red-600", bg: "bg-red-50" },
                { status: "late", label: "Late", color: "text-amber-600", bg: "bg-amber-50" },
                { status: "leave", label: "Leave", color: "text-purple-600", bg: "bg-purple-50" },
              ].map((s) => (
                <div key={s.status} className={`rounded-lg ${s.bg} p-3 text-center`}>
                  <p className={`text-lg font-bold ${s.color}`}>{statusCounts(s.status)}</p>
                  <p className={`text-xs ${s.color}`}>{s.label}</p>
                </div>
              ))}
            </div>

            {/* Student List */}
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted">
                      <th className="px-4 py-3 font-medium text-text-muted">#</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Name</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Roll</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, idx) => (
                      <tr key={student.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                        <td className="px-4 py-3 text-text-muted">{idx + 1}</td>
                        <td className="px-4 py-3 font-medium text-text">{student.profiles?.name || "Unknown"}</td>
                        <td className="px-4 py-3 text-text">{student.roll_number || "-"}</td>
                        <td className="px-4 py-3">
                          {getStatus(student.id) ? (
                            <span className={
                              getStatus(student.id) === "present" ? "badge-success" :
                              getStatus(student.id) === "absent" ? "badge-danger" :
                              getStatus(student.id) === "late" ? "badge-warning" :
                              "badge-info"
                            }>
                              {getStatus(student.id).charAt(0).toUpperCase() + getStatus(student.id).slice(1)}
                            </span>
                          ) : (
                            <span className="text-text-muted">Not marked</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            {["present", "absent", "late", "leave"].map((status) => (
                              <button
                                key={status}
                                onClick={() => setStatus(student.id, status)}
                                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                  getStatus(student.id) === status
                                    ? status === "present" ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300"
                                      : status === "absent" ? "bg-red-100 text-red-700 ring-1 ring-red-300"
                                      : status === "late" ? "bg-amber-100 text-amber-700 ring-1 ring-amber-300"
                                      : "bg-purple-100 text-purple-700 ring-1 ring-purple-300"
                                    : "bg-surface-muted text-text-muted hover:bg-surface-muted/80"
                                }`}
                              >
                                {status === "present" ? "P" : status === "absent" ? "A" : status === "late" ? "L" : "LV"}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button onClick={saveAttendance} disabled={saving} className="btn-primary">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}
                Save Attendance
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
