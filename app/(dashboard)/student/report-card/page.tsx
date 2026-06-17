"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Loader2,
  Download,
  Printer,
  School,
} from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

interface MarkEntry {
  subject: string;
  exam_type: string;
  total_marks: number;
  obtained_marks: number;
  grade: string | null;
}

interface StudentInfo {
  id: string;
  roll_number: string | null;
  admission_number: string | null;
  date_of_birth: string | null;
  classes: { name: string; grade: string; section: string } | null;
}

interface SchoolSettings {
  school_name: string;
  tagline: string | null;
  logo_url: string | null;
  address: string | null;
}

export default function StudentReportCard() {
  const supabase = createClient();
  const { profile, user } = useAuth();
  const reportRef = useRef<HTMLDivElement>(null);

  const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null);
  const [marks, setMarks] = useState<MarkEntry[]>([]);
  const [school, setSchool] = useState<SchoolSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const fetchData = async () => {
      // School info
      const { data: schoolData } = await supabase
        .from("school_settings")
        .select("school_name, tagline, logo_url, address")
        .maybeSingle();
      if (schoolData) setSchool(schoolData);

      // Student info
      const { data: student } = await supabase
        .from("students")
        .select("id, roll_number, admission_number, date_of_birth, classes(name, grade, section)")
        .eq("user_id", user.id)
        .maybeSingle();
      if (student) {
        setStudentInfo(student as unknown as StudentInfo);

        // Marks
        const { data: marksData } = await supabase
          .from("marks")
          .select("subject, exam_type, total_marks, obtained_marks, grade")
          .eq("student_id", student.id)
          .order("created_at", { ascending: false });
        if (marksData) setMarks(marksData as MarkEntry[]);
      }
      setLoading(false);
    };
    fetchData();
  }, [user?.id]);

  // Group marks by exam type
  const examGroups = marks.reduce((acc, m) => {
    if (!acc[m.exam_type]) acc[m.exam_type] = [];
    acc[m.exam_type].push(m);
    return acc;
  }, {} as Record<string, MarkEntry[]>);

  // Totals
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
      pdf.save(`${school?.school_name || "School"}_Report_Card_${profile?.name || "Student"}.pdf`);
    } catch (err) {
      console.error("PDF generation failed", err);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-muted">
        <Navbar />
        <main className="mx-auto flex max-w-4xl items-center justify-center px-4 py-24">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <Link
              href="/student/results"
              className="mb-2 inline-flex items-center gap-1 text-sm text-text-muted hover:text-text"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Results
            </Link>
            <h1 className="text-2xl font-bold text-text">Report Card</h1>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="btn-secondary"
            >
              <Printer className="h-4 w-4" />
              Print
            </button>
            <button
              onClick={downloadPDF}
              disabled={downloading}
              className="btn-primary"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Download PDF
            </button>
          </div>
        </div>

        {marks.length === 0 ? (
          <div className="card py-16 text-center">
            <Award className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <h3 className="mb-1 text-lg font-semibold text-text">No Marks Available</h3>
            <p className="text-sm text-text-muted">
              Your report card will be available once teachers enter your marks.
            </p>
          </div>
        ) : (
          /* Report Card Content */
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
            <div className="mb-6 grid grid-cols-2 gap-4 rounded-lg bg-gray-50 p-4 text-sm print:bg-gray-50">
              <div>
                <span className="text-gray-500">Student Name:</span>
                <span className="ml-2 font-semibold text-gray-900">
                  {profile?.name || "—"}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Class:</span>
                <span className="ml-2 font-semibold text-gray-900">
                  {studentInfo?.classes
                    ? `${studentInfo.classes.name} (${studentInfo.classes.section})`
                    : "—"}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Roll Number:</span>
                <span className="ml-2 font-semibold text-gray-900">
                  {studentInfo?.roll_number || "—"}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Admission No:</span>
                <span className="ml-2 font-semibold text-gray-900">
                  {studentInfo?.admission_number || "—"}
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
                        <th className="border border-gray-300 px-3 py-2 text-left font-medium text-gray-600">
                          Subject
                        </th>
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-600">
                          Obtained
                        </th>
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-600">
                          Total
                        </th>
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-600">
                          Grade
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((m, idx) => (
                        <tr key={idx} className="print:bg-white">
                          <td className="border border-gray-300 px-3 py-2 font-medium text-gray-800">
                            {m.subject}
                          </td>
                          <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">
                            {m.obtained_marks}
                          </td>
                          <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">
                            {m.total_marks}
                          </td>
                          <td className="border border-gray-300 px-3 py-2 text-center font-bold text-gray-800">
                            {m.grade || "—"}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-gray-50 font-semibold">
                        <td className="border border-gray-300 px-3 py-2 text-gray-700">
                          {examType} Total
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">
                          {groupObtained}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">
                          {groupTotal}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-center text-gray-800">
                          {groupTotal > 0
                            ? getGrade((groupObtained / groupTotal) * 100).grade
                            : "—"}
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
        )}
      </main>

      {/* Print styles */}
      <style jsx global>{`
        @media print {
          body { background: white !important; }
          nav, button { display: none !important; }
        }
      `}</style>
    </div>
  );
}
