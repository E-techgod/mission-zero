import { createClient } from "@/lib/supabase/server";
import type { DashboardData } from "@/lib/types";
import { getDaysEarly, isLateAssignment } from "@/lib/utils/mission-zero";

type AssignmentRecord = {
  id: string;
  title: string;
  course: string;
  due_at: string;
  status: "pending" | "needs_proof" | "submitted" | "overdue";
  submitted_at: string | null;
};

type UploadRecord = {
  id: string;
  assignment_id: string;
  file_name: string;
  uploaded_at: string | null;
  status: "uploading" | "uploaded" | "failed";
};

type StreakRecord = {
  current_streak: number;
} | null;

function formatDueLabel(iso: string) {
  const date = new Date(iso);
  const now = new Date();

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  const isTomorrow =
    date.getFullYear() === tomorrow.getFullYear() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getDate() === tomorrow.getDate();

  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  if (sameDay) return `Due today, ${time}`;
  if (isTomorrow) return `Due tomorrow, ${time}`;

  return `Due ${date.toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

function formatCompletedLabel(iso: string | null, dueAt: string) {
  if (!iso) return "Completed recently";

  const date = new Date(iso);
  const now = new Date();

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const base = sameDay
    ? `Completed today, ${date.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })}`
    : `Completed ${date.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })}`;

  const daysEarly = getDaysEarly(dueAt, iso);

  if (daysEarly === null) return base;
  if (daysEarly === 0) return `${base} · on time`;
  if (daysEarly === 1) return `${base} · 1 day early`;

  return `${base} · ${daysEarly} days early`;
}

function isDueToday(iso: string) {
  const date = new Date(iso);
  const now = new Date();

  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

function startOfWeek(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfWeek(date: Date) {
  const start = startOfWeek(date);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return end;
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createClient();

  const now = new Date();
  const weekStart = startOfWeek(now).getTime();
  const weekEnd = endOfWeek(now).getTime();

  const [assignments, recentCompleted, uploads, streak] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, course, due_at, status, submitted_at")
      .order("due_at", { ascending: true }),

    supabase
      .from("assignments")
      .select("id, title, course, due_at, status, submitted_at")
      .eq("status", "submitted")
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(5),

    supabase
      .from("uploads")
      .select("id, assignment_id, file_name, uploaded_at, status")
      .eq("status", "uploaded")
      .order("uploaded_at", { ascending: false })
      .limit(20),

    supabase
      .from("streak_tracking")
      .select("current_streak")
      .maybeSingle(),
  ]);

  const assignmentItems = (assignments.data ?? []) as AssignmentRecord[];
  const recentCompletedItems = (recentCompleted.data ?? []) as AssignmentRecord[];
  const uploadItems = (uploads.data ?? []) as UploadRecord[];
  const streakItem = streak.data as StreakRecord;

  const pendingAssignments = assignmentItems.filter(
    (assignment) => assignment.submitted_at === null && !isLateAssignment(assignment),
  );
  const overdueAssignments = assignmentItems.filter(
    (assignment) => assignment.submitted_at === null && isLateAssignment(assignment),
  );

  const dueTodayCount = pendingAssignments.filter((assignment) => isDueToday(assignment.due_at)).length;
  const dueThisWeekCount = pendingAssignments.filter((assignment) => {
    const due = new Date(assignment.due_at).getTime();
    return due >= weekStart && due < weekEnd;
  }).length;

  const completedThisWeek = assignmentItems.filter((assignment) => {
    if (!assignment.submitted_at) return false;
    const submitted = new Date(assignment.submitted_at).getTime();
    return submitted >= weekStart && submitted < weekEnd;
  }).length;

  const completedToday = assignmentItems.filter((assignment) => {
    if (!assignment.submitted_at) return false;
    return isDueToday(assignment.submitted_at);
  }).length;

  return {
    pendingCount: pendingAssignments.length,
    overdueCount: overdueAssignments.length,
    dueTodayCount,
    dueThisWeekCount,
    completedThisWeek,
    completedToday,
    zeroStreakDays: streakItem?.current_streak ?? 0,
    upcomingItems: pendingAssignments.slice(0, 5).map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      course: assignment.course,
      dueLabel: formatDueLabel(assignment.due_at),
      status: isDueToday(assignment.due_at) ? "due-today" : "pending",
    })),
    overdueItems: overdueAssignments.slice(0, 5).map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      course: assignment.course,
      dueLabel: formatDueLabel(assignment.due_at),
      status: "late",
    })),
    recentItems: recentCompletedItems.map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      course: assignment.course,
      dueLabel: formatCompletedLabel(assignment.submitted_at, assignment.due_at),
      status: "completed",
    })),
    nextUrgentTask:
      pendingAssignments.length > 0
        ? {
            id: pendingAssignments[0].id,
            title: pendingAssignments[0].title,
            course: pendingAssignments[0].course,
            dueDate: formatDueLabel(pendingAssignments[0].due_at),
          }
        : null,
  };
}
