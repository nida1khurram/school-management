"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import {
  Calendar, Loader2, Clock,
} from "lucide-react";

interface TimetableEntry {
  id: string;
  day_of_week: number;
  period: number;
  subject: string;
  teacher: { name: string } | null;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const PERIODS = [1, 2, 3, 4, 5, 6];

export default function StudentTimetable() {
  const supabase = createClient();
  const { user } = useAuth();
  const [studentInfo, setStudentInfo] = useState<{ id: string; class_id: string | null } | null>(null);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);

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
      .from("timetable")
      .select("id, day_of_week, period, subject, teacher:profiles!teacher_id(name)")
      .eq("class_id", studentInfo.class_id)
      .order("day_of_week")
      .order("period")
      .then(({ data }) => {
        if (data) setTimetable(data as unknown as TimetableEntry[]);
        setLoading(false);
      });
  }, [studentInfo?.class_id]);

  // Build grid
  const grid: Record<number, Record<number, TimetableEntry>> = {};
  timetable.forEach((t) => {
    if (!grid[t.day_of_week]) grid[t.day_of_week] = {};
    grid[t.day_of_week][t.period] = t;
  });

  const today = new Date().getDay(); // 0=Sun, 1=Mon, ..., 5=Fri
  const todayIndex = today >= 1 && today <= 5 ? today - 1 : -1;

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">Timetable</h1>
          <p className="text-sm text-text-muted">Your weekly class schedule</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : timetable.length === 0 ? (
          <div className="card py-16 text-center">
            <Calendar className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <h3 className="mb-1 text-lg font-semibold text-text">No Timetable</h3>
            <p className="text-sm text-text-muted">Timetable has not been set up for your class yet.</p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-border bg-surface-muted">
                    <th className="sticky left-0 z-10 bg-surface-muted px-4 py-3 font-medium text-text-muted min-w-[80px]">
                      Period
                    </th>
                    {DAYS.map((day, idx) => (
                      <th key={day} className={`px-4 py-3 text-center font-medium ${
                        idx === todayIndex ? "text-primary" : "text-text-muted"
                      }`}>
                        {day}
                        {idx === todayIndex && (
                          <span className="ml-1.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                            Today
                          </span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERIODS.map((period) => (
                    <tr key={period} className="border-b border-border transition-colors hover:bg-surface-muted/30">
                      <td className="sticky left-0 z-10 bg-surface px-4 py-3 font-medium text-text">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-text-muted" />
                          <span>{period}</span>
                        </div>
                      </td>
                      {DAYS.map((_, dayIdx) => {
                        const dayNum = dayIdx + 1;
                        const entry = grid[dayNum]?.[period];
                        return (
                          <td key={`${dayNum}-${period}`} className={`px-4 py-3 text-center ${
                            dayIdx === todayIndex ? "bg-primary/5" : ""
                          }`}>
                            {entry ? (
                              <div className="mx-auto max-w-[180px]">
                                <p className="font-medium text-text">{entry.subject}</p>
                                {entry.teacher && (
                                  <p className="text-xs text-text-muted truncate">{entry.teacher.name}</p>
                                )}
                              </div>
                            ) : (
                              <span className="text-text-muted text-xs">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Legend */}
        {timetable.length > 0 && (
          <div className="mt-6 card p-4">
            <h3 className="mb-3 text-sm font-semibold text-text">Subjects</h3>
            <div className="flex flex-wrap gap-3">
              {[...new Set(timetable.map((t) => t.subject))].map((subject) => (
                <div key={subject} className="flex items-center gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-primary/20" />
                  <span className="text-xs text-text">{subject}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
