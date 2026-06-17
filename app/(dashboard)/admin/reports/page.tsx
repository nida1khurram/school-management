"use client";

import Navbar from "@/components/ui/navbar";
import Link from "next/link";
import { FileText, Award, ArrowLeft } from "lucide-react";

const reportOptions = [
  {
    label: "Fee Reports",
    description: "Monthly paid/unpaid grid, yearly fee summary, and charts",
    icon: FileText,
    href: "/admin/reports/fees",
    color: "bg-blue-50 text-blue-700",
  },
  {
    label: "Report Card",
    description: "Generate and download academic report cards for any student",
    icon: Award,
    href: "/admin/reports/report-card",
    color: "bg-emerald-50 text-emerald-700",
  },
];

export default function AdminReports() {
  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1 text-sm text-text-muted hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-text">Reports</h1>
          <p className="text-sm text-text-muted">
            View reports and generate report cards
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {reportOptions.map((option) => {
            const Icon = option.icon;
            return (
              <Link
                key={option.href}
                href={option.href}
                className="card-hover p-6 transition-all hover:translate-y-[-2px]"
              >
                <div className={`mb-3 inline-flex rounded-lg p-3 ${option.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mb-1 text-lg font-semibold text-text">
                  {option.label}
                </h3>
                <p className="text-sm text-text-muted">{option.description}</p>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
