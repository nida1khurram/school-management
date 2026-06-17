"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useRef } from "react";
import {
  Search,
  Users,
  Loader2,
  Download,
  Printer,
  School,
  ArrowLeft,
  Award,
} from "lucide-react";
import Link from "next/link";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

interface MarkEntry {
  subject: string;
  exam_type: string;
  total_marks: number;
  obtained_marks: number;
  grade: string | null;
}

interface StudentResult {
  id: string;
  roll_number: string | null;
  admission_number: string | null;
  profiles: { name: string } | null;
  classes: { name: string; grade: string; section: string } | null;
}

interface SchoolSettings {
  school_name: string;
  tagline: string | null;
  logo_url: string | null;
  address: string | null;
}

export default function AdminReportCard() {
  const supabase = createClient();
  const { profile } = useAuth();
  const reportRef = useRef<HTMLDivElement>(null);

  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<StudentResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentResult | null>(null);
  const [marks, setMarks] = useState<MarkEntry[]>([]);
  const [school, setSchool] = useState<SchoolSettings | null>(null);
  const [fetchingMarks, setFetchingMarks] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    supabase
      .from("school_settings")
      .select("school_name, tagline, logo_url, address")
      .maybeSingle()
      .then(({ data }) => {
        if (data) setSchool(data);
      });
  }, []);

  const handleSearch = async () => {
    if (!search.trim()) return;
    setLoading(true);
    setSearched(true);
    setSelectedStudent(null);
    setMarks([]);

    const { data } = await supabase
      .from("students")
      .select("id, roll_number, admission_number, profiles!inner(name), classes(name, grade, section)")
      .or(`profiles.name.ilike.%${search}%,roll_number.ilike.%${search}%,admission_number.ilike.%${search}%`)
      .limit(20);

    if (data) setStudents(data as unknown as StudentResult[]);
    setLoading(false);
  };

  const selectStudent = async (student: StudentResult) => {
    setSelectedStudent(student);
    setFetchingMarks(true);

    const { data: marksData } = await supabase
      .from("marks")
      .select("subject, exam_type, total_marks, obtained_marks, grade")
      .eq("student_id", student.id)
      .order("created_at", { ascending: false });

    if (marksData) setMarks(marksData as MarkEntry[]);
    setFetchingMarks(false);
  };

  // Group marks by exam type
  const examGroups = marks.reduce((acc, m) => {
    if (!acc[m.exam_type]) acc[m.exam_type] = [];
    acc[m.exam_type].push(m);
    return acc;
  }, {} as Record<string, MarkEntry[]>);

  const totalMarks = marks.reduce((s, m) => s + m.total_marks, 0);
  const obtainedMarks = marks.reduce((s, m) => s + m.obtained_marks, 0);
  const percentage = totalMarks > 0 ? ((obtainedMarks / totalMarks) * 100).toFixed(1) : "0.0";

  const getGrade = (pct: number) => {
    if (pct >= 90) return { grade: "A+", color: "text-emerald-600" };
    if (pct >= 80) return { grade: "A", color: "text-emerald-600" };
    if (pct >= 70) return { grade: "B", color: "text-blue-600" };
    if (pct >= 60) return { grade: "C", color: "text-amber-600" };
    if (pct >= 50) return { grade: "D", color: "text-orange-600" };
    return { grade: "F", color: "text-red-600" };
  };
  const gradeInfo = getGrade(parseFloat(percentage));

  const downloadPDF = async () => {
    if (!reportRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(
        `${school?.school_name || "School"}_Report_Card_${selectedStudent?.profiles?.name || "Student"}.pdf`
      );
    } catch (err) {
      console.error("PDF generation failed", err);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1 text-sm text-text-muted hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-text">Generate Report Card</h1>
          <p className="text-sm text-text-muted">
            Search for a student and generate their academic report card
          </p>
        </div>

        {/* Search */}
        <div className="card mb-6 p-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="input-field pl-10"
                placeholder="Search by student name, roll number, or admission number..."
              />
            </div>
            <button onClick={handleSearch} disabled={loading} className="btn-primary">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Search
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          {/* Student List */}
          <div>
            {loading ? (
              <div className="card flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : searched && students.length === 0 ? (
              <div className="card py-8 text-center">
                <Users className="mx-auto mb-2 h-8 w-8 text-text-muted" />
                <p className="text-sm text-text-muted">No students found</p>
              </div>
            ) : students.length > 0 ? (
              <div className="card">
                <div className="border-b border-border px-4 py-2.5">
                  <p className="text-sm font-medium text-text-muted">
                    {students.length} student{students.length !== 1 ? "s" : ""} found
                  </p>
                </div>
                <div className="divide-y divide-border">
                  {students.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => selectStudent(s)}
                      className={`w-full px-4 py-3 text-left transition-colors hover:bg-surface-muted ${
                        selectedStudent?.id === s.id ? "bg-primary/5" : ""
                      }`}
                    >
                      <p className="font-medium text-text">{s.profiles?.name || "Unknown"}</p>
                      <p className="text-xs text-text-muted">
                        Roll: {s.roll_number || "—"} | Class:{" "}
                        {s.classes ? `${s.classes.name} (${s.classes.section})` : "—"}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Report Card Preview */}
          <div>
            {!selectedStudent ? (
              <div className="card py-16 text-center">
                <Award className="mx-auto mb-3 h-12 w-12 text-text-muted" />
                <p className="text-text-muted">Search and select a student to view their report card</p>
              </div>
            ) : fetchingMarks ? (
              <div className="card flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : marks.length === 0 ? (
              <div className="card py-12 text-center">
                <Award className="mx-auto mb-2 h-8 w-8 text-text-muted" />
                <p className="font-medium text-text">No Marks Available</p>
                <p className="text-sm text-text-muted">
                  {selectedStudent.profiles?.name} has no marks recorded yet.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-3 flex justify-end gap-2">
                  <button onClick={handlePrint} className="btn-secondary text-sm">
                    <Printer className="h-4 w-4" />
                    Print
                  </button>
                  <button onClick={downloadPDF} disabled={downloading} className="btn-primary text-sm">
                    {downloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Download PDF
                  </button>
                </div>

                {/* Report Card Content */}
                <div
                  ref={reportRef}
                  className="overflow-hidden rounded-xl border border-border bg-white p-8 shadow-sm print:border-none print:shadow-none"
                >
                  {/* Header */}
                  <div className="mb-8 border-b border-border pb-6 text-center">
                    <div className="mb-2 flex items-center justify-center gap-2">
                      <School className="h-6 w-6 text-primary" />
                      <h2 className="text-2xl font-bold text-gray-900">
                        {school?.school_name || "School Name"}
                      </h2>
                    </div>
                    {school?.tagline && (
                      <p className="text-sm text-gray-500 italic">{school.tagline}</p>
                    )}
                    {school?.address && (
                      <p className="text-xs text-gray-400">{school.address}</p>
                    )}
                    <h3 className="mt-2 text-lg font-semibold uppercase tracking-wider text-gray-700">
                      Academic Report Card
                    </h3>
                  </div>

                  {/* Student Info */}
                  <div className="mb-6 grid grid-cols-2 gap-4 rounded-lg bg-gray-50 p-4 text-sm">
                    <div>
                      <span className="text-gray-500">Student Name:</span>
                      <span className="ml-2 font-semibold text-gray-900">
                        {selectedStudent.profiles?.name || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Class:</span>
                      <span className="ml-2 font-semibold text-gray-900">
                        {selectedStudent.classes
                          ? `${selectedStudent.classes.name} (${selectedStudent.classes.section})`
                          : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Roll Number:</span>
                      <span className="ml-2 font-semibold text-gray-900">
                        {selectedStudent.roll_number || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Admission No:</span>
                      <span className="ml-2 font-semibold text-gray-900">
                        {selectedStudent.admission_number || "—"}
                      </span>
                    </div>
                  </div>

                  {/* Marks Tables */}
                  {Object.entries(examGroups).map(([examType, entries]) => {
                    const groupTotal = entries.reduce((s, m) => s + m.total_marks, 0);
                    const groupObtained = entries.reduce((s, m) => s + m.obtained_marks, 0);
                    return (
                      <div key={examType} className="mb-6">
                        <h4 className="mb-2 text-sm font-bold uppercase tracking-wider text-gray-700">
                          {examType}
                        </h4>
                        <table className="w-full border-collapse text-sm">
                          <thead>
                            <tr className="bg-gray-100">
                              <th className="border border-gray-300 px-3 py-2 text-left font-medium text-gray-600">Subject</th>
                              <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-600">Obtained</th>
                              <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-600">Total</th>
                              <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-600">Grade</th>
                            </tr>
                          </thead>
                          <tbody>
                            {entries.map((m, idx) => (
                              <tr key={idx}>
                                <td className="border border-gray-300 px-3 py-2 font-medium text-gray-800">{m.subject}</td>
                                <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">{m.obtained_marks}</td>
                                <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">{m.total_marks}</td>
                                <td className="border border-gray-300 px-3 py-2 text-center font-bold text-gray-800">{m.grade || "—"}</td>
                              </tr>
                            ))}
                            <tr className="bg-gray-50 font-semibold">
                              <td className="border border-gray-300 px-3 py-2 text-gray-700">{examType} Total</td>
                              <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">{groupObtained}</td>
                              <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">{groupTotal}</td>
                              <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">
                                {groupTotal > 0 ? getGrade((groupObtained / groupTotal) * 100).grade : "—"}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    );
                  })}

                  {/* Overall Summary */}
                  <div className="mt-8 rounded-lg bg-gradient-to-r from-primary/5 to-primary/10 p-5 print:bg-gray-100">
                    <div className="grid grid-cols-4 gap-4 text-center">
                      <div>
                        <p className="text-xs text-gray-500">Total Marks</p>
                        <p className="text-xl font-bold text-gray-900">{totalMarks}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Obtained</p>
                        <p className="text-xl font-bold text-gray-900">{obtainedMarks}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Percentage</p>
                        <p className={`text-xl font-bold ${gradeInfo.color}`}>{percentage}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Grade</p>
                        <p className={`text-xl font-bold ${gradeInfo.color}`}>{gradeInfo.grade}</p>
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="mt-8 border-t border-border pt-4 text-center text-xs text-gray-400">
                    <p>Generated on {new Date().toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" })}</p>
                    <p className="mt-1">This is a computer-generated report card.</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      <style jsx global>{`
        @media print {
          body { background: white !important; }
          nav, button:not(.no-print) { display: none !important; }
        }
      `}</style>
    </div>
  );
}
