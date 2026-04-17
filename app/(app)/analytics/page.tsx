import { PageShell } from "@/components/app-shell/page-shell";
import { AnalyticsCharts } from "@/components/analytics/analytics-charts";
import { AnalyticsSummaryCards } from "@/components/analytics/analytics-summary-cards";
import { createClient } from "@/lib/supabase/server";
import {
  getAverageDaysEarly,
  getDaysEarly,
} from "@/lib/utils/mission-zero";

type AssignmentRow = {
  id: string;
  title: string;
  course: string;
  due_at: string;
  status: "pending" | "needs_proof" | "submitted" | "overdue";
  submitted_at: string | null;
  created_at?: string | null;
};

type StreakDayRow = {
  day: string;
  achieved_zero: boolean;
};

type StreakTrackingRow = {
  current_streak: number;
};

function startOfToday(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatDayShort(date: Date) {
  return date.toLocaleDateString([], { weekday: "short" });
}

function formatIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function buildWeeklyCompletionSeries(assignments: AssignmentRow[]) {
  const today = startOfToday();
  const start = addDays(today, -6);

  const points = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index);
    const iso = formatIsoDate(date);

    const completed = assignments.filter((assignment) => {
      if (!assignment.submitted_at) return false;
      return formatIsoDate(new Date(assignment.submitted_at)) === iso;
    }).length;

    return {
      day: formatDayShort(date),
      completed,
    };
  });

  return points;
}

function buildZeroBacklogSeries(days: StreakDayRow[]) {
  const today = startOfToday();
  const start = addDays(today, -13);

  return Array.from({ length: 14 }, (_, index) => {
    const date = addDays(start, index);
    const iso = formatIsoDate(date);

    const match = days.find((row) => row.day === iso);

    return {
      day: formatDayShort(date),
      zero: match?.achieved_zero ? 1 : 0,
    };
  });
}

function buildWorkloadByCourse(assignments: AssignmentRow[]) {
  const map = new Map<string, number>();

  for (const assignment of assignments) {
    map.set(assignment.course, (map.get(assignment.course) ?? 0) + 1);
  }

  return [...map.entries()]
    .map(([course, count]) => ({ course, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

function buildSubmissionTiming(assignments: AssignmentRow[]) {
  const buckets = [
    { bucket: "Late", count: 0 },
    { bucket: "Same day", count: 0 },
    { bucket: "1 day early", count: 0 },
    { bucket: "2–3 days early", count: 0 },
    { bucket: "4+ days early", count: 0 },
  ];

  for (const assignment of assignments) {
    const daysEarly = getDaysEarly(assignment.due_at, assignment.submitted_at);

    if (daysEarly === null) continue;

    if (daysEarly === 0) {
      const due = new Date(assignment.due_at).getTime();
      const submitted = assignment.submitted_at
        ? new Date(assignment.submitted_at).getTime()
        : due;

      if (submitted > due) {
        buckets[0].count += 1;
      } else {
        buckets[1].count += 1;
      }
    } else if (daysEarly === 1) {
      buckets[2].count += 1;
    } else if (daysEarly >= 2 && daysEarly <= 3) {
      buckets[3].count += 1;
    } else if (daysEarly >= 4) {
      buckets[4].count += 1;
    }
  }

  return buckets;
}

export default async function AnalyticsPage() {
  const supabase = await createClient();

  const today = startOfToday();
  const fourteenDaysAgo = addDays(today, -13);
  const weekStart = addDays(today, -6);

  const [
    assignmentsResult,
    dailyZeroModeResult,
    streakTrackingResult,
  ] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, course, due_at, status, submitted_at, created_at")
      .order("due_at", { ascending: true }),

    supabase
      .from("daily_zero_mode")
      .select("day, achieved_zero")
      .gte("day", formatIsoDate(fourteenDaysAgo))
      .order("day", { ascending: true }),

    supabase
      .from("streak_tracking")
      .select("current_streak")
      .maybeSingle(),
  ]);

  const assignments = (assignmentsResult.data ?? []) as AssignmentRow[];
  const dailyZeroMode = (dailyZeroModeResult.data ?? []) as StreakDayRow[];
  const streakTracking = streakTrackingResult.data as StreakTrackingRow | null;

  const submittedAssignments = assignments.filter(
    (assignment) => Boolean(assignment.submitted_at) || assignment.status === "submitted",
  );

  const weeklyCompletions = buildWeeklyCompletionSeries(submittedAssignments);
  const zeroBacklogSeries = buildZeroBacklogSeries(dailyZeroMode);
  const workloadByCourse = buildWorkloadByCourse(assignments);
  const submissionTiming = buildSubmissionTiming(submittedAssignments);

  const weekCompleted = submittedAssignments.filter((assignment) => {
    if (!assignment.submitted_at) return false;
    return new Date(assignment.submitted_at).getTime() >= weekStart.getTime();
  }).length;

  const currentStreak = streakTracking?.current_streak ?? 0;
  const avgDaysEarly = getAverageDaysEarly(submittedAssignments);

  const busiestCourse =
    workloadByCourse.length > 0 ? workloadByCourse[0].course : null;

  return (
    <PageShell
      title="Analytics"
      description="Track output, streak consistency, course load, and how early you submit before deadlines."
    >
      <div className="space-y-6">
        <section className="overflow-hidden rounded-[2rem] border bg-card shadow-sm">
          <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_.9fr] md:p-8">
            <div>
              <p className="inline-flex rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
                Mission Zero insights
              </p>

              <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
                See how your work actually gets cleared.
              </h1>

              <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
                This view focuses on proof-backed completions, zero-backlog consistency,
                course pressure, and whether you submit early or right before deadlines.
              </p>
            </div>

            <div className="rounded-[1.75rem] border bg-background p-5">
              <p className="text-sm text-muted-foreground">Current streak</p>
              <p className="mt-2 text-5xl font-semibold">{currentStreak}</p>
              <p className="mt-3 text-sm text-muted-foreground">
                Days in a row where you achieved zero backlog.
              </p>
            </div>
          </div>
        </section>

        <AnalyticsSummaryCards
          weekCompleted={weekCompleted}
          currentStreak={currentStreak}
          avgDaysEarly={avgDaysEarly}
          busiestCourse={busiestCourse}
        />

        <AnalyticsCharts
          weeklyCompletions={weeklyCompletions}
          zeroBacklogSeries={zeroBacklogSeries}
          workloadByCourse={workloadByCourse}
          submissionTiming={submissionTiming}
        />
      </div>
    </PageShell>
  );
}