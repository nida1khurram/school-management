"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import {
  BookOpen, Loader2, Calendar, Clock,
} from "lucide-react";

interface HomeworkItem {
  id: string;
  title: string;
  subject: string;
  description: string | null;
  due_date: string | null;
  created_at: string;
  teacher_id: string;
  teacher: { name: string } | null;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function StudentHomework() {
  const supabase = createClient();
  const { user } = useAuth();
  const [studentInfo, setStudentInfo] = useState<{ id: string; class_id: string | null } | null>(null);
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "upcoming" | "past">("upcoming");

  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from("students")
      .select("id, class_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setStudentInfo(data);
      });
  }, [user?.id]);

  useEffect(() => {
    if (!studentInfo?.class_id) { setLoading(false); return; }
    supabase
      .from("homework")
      .select("id, title, subject, description, due_date, created_at, teacher_id, teacher:profiles!teacher_id(name)")
      .eq("class_id", studentInfo.class_id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setHomeworks(data as unknown as HomeworkItem[]);
        setLoading(false);
      });
  }, [studentInfo?.class_id]);

  const today = new Date().toISOString().split("T")[0];
  const filteredHomeworks = homeworks.filter((hw) => {
    if (filter === "all") return true;
    if (filter === "upcoming") return hw.due_date ? hw.due_date >= today : true;
    if (filter === "past") return hw.due_date ? hw.due_date < today : false;
    return true;
  });

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">Homework</h1>
            <p className="text-sm text-text-muted">View homework assigned to your class</p>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb-6 p-4">
          <div className="flex gap-2">
            {(["upcoming", "all", "past"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  filter === f ? "bg-primary text-white" : "bg-surface-muted text-text-muted hover:text-text"
                }`}
              >
                {f === "upcoming" ? "Upcoming" : f === "past" ? "Past" : "All"}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filteredHomeworks.length === 0 ? (
          <div className="card py-16 text-center">
            <BookOpen className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <h3 className="mb-1 text-lg font-semibold text-text">No Homework</h3>
            <p className="text-sm text-text-muted">No homework assignments found.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredHomeworks.map((hw) => {
              const isOverdue = hw.due_date ? hw.due_date < today : false;
              return (
                <div key={hw.id} className={`card p-5 ${isOverdue ? "border-l-4 border-l-red-400" : "border-l-4 border-l-primary"}`}>
                  <div className="mb-3">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="rounded bg-surface-muted px-2 py-0.5 text-xs font-medium text-text-muted">
                        {hw.subject}
                      </span>
                      {isOverdue && (
                        <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                          Overdue
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-text">{hw.title}</h3>
                  </div>

                  {hw.description && (
                    <p className="mb-3 text-sm text-text-muted line-clamp-3">{hw.description}</p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-text-muted">
                    {hw.due_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Due: {new Date(hw.due_date).toLocaleDateString()}
                      </span>
                    )}
                    <span className="flex items-center gap-1 ml-auto">
                      <Clock className="h-3.5 w-3.5" />
                      {hw.teacher?.name || "Teacher"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
