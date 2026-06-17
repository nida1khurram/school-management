"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  Users, Search, Loader2,
  ChevronLeft, ChevronRight,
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
  date_of_birth: string | null;
  gender: string | null;
  is_active: boolean;
  profiles: { name: string; email: string } | null;
}

const ITEMS_PER_PAGE = 15;

export default function TeacherStudents() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Fetch teacher's assigned classes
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

  // Fetch students for selected class
  const fetchStudents = useCallback(async () => {
    if (!selectedClass) { setStudents([]); setLoading(false); return; }
    setLoading(true);
    let q = supabase
      .from("students")
      .select("id, roll_number, date_of_birth, gender, is_active, profiles!inner(name, email)", { count: "exact" })
      .eq("class_id", selectedClass);

    if (search) q = q.ilike("profiles.name", `%${search}%`);

    const from = (page - 1) * ITEMS_PER_PAGE;
    const to = from + ITEMS_PER_PAGE - 1;
    const { data, count } = await q
      .order("roll_number", { ascending: true, nullsFirst: true })
      .range(from, to);

    if (data) setStudents(data as unknown as Student[]);
    if (count !== null) setTotal(count);
    setLoading(false);
  }, [selectedClass, search, page]);

  useEffect(() => { setPage(1); }, [selectedClass, search]);
  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">My Students</h1>
          <p className="text-sm text-text-muted">View students in your assigned classes</p>
        </div>

        {/* Filters */}
        <div className="card mb-6 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="input-field min-w-[200px]"
            >
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.grade})</option>
              ))}
            </select>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search by name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-field pl-10"
              />
            </div>
          </div>
        </div>

        {!selectedClass ? (
          <div className="card py-16 text-center">
            <Users className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <p className="text-text-muted">Select a class to view students</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : students.length === 0 ? (
          <div className="card py-16 text-center">
            <Users className="mx-auto mb-3 h-10 w-10 text-text-muted" />
            <p className="text-text-muted">No students found in this class</p>
          </div>
        ) : (
          <>
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted">
                      <th className="px-4 py-3 font-medium text-text-muted">#</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Name</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Roll No.</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Gender</th>
                      <th className="px-4 py-3 font-medium text-text-muted">DOB</th>
                      <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, idx) => (
                      <tr key={student.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                        <td className="px-4 py-3 text-text-muted">{(page - 1) * ITEMS_PER_PAGE + idx + 1}</td>
                        <td className="px-4 py-3 font-medium text-text">{student.profiles?.name || "Unknown"}</td>
                        <td className="px-4 py-3 text-text">{student.roll_number || "-"}</td>
                        <td className="px-4 py-3 capitalize text-text">{student.gender || "-"}</td>
                        <td className="px-4 py-3 text-text">
                          {student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span className={student.is_active ? "badge-success" : "badge-danger"}>
                            {student.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border px-4 py-3">
                  <p className="text-sm text-text-muted">Page {page} of {totalPages}</p>
                  <div className="flex gap-2">
                    <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                      className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
                    <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                      className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
                  </div>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-text-muted">Total: {total} student{total !== 1 ? "s" : ""}</p>
          </>
        )}
      </main>
    </div>
  );
}
