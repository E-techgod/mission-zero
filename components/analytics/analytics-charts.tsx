"use client";

import { ChartCard } from "@/components/analytics/chart-card";
import { cn } from "@/lib/utils";

type WeeklyCompletionPoint = {
  day: string;
  completed: number;
};

type StreakPoint = {
  day: string;
  zero: number;
};

type CourseWorkloadPoint = {
  course: string;
  count: number;
};

type SubmissionTimingPoint = {
  bucket: string;
  count: number;
};

type AnalyticsChartsProps = {
  weeklyCompletions: WeeklyCompletionPoint[];
  zeroBacklogSeries: StreakPoint[];
  workloadByCourse: CourseWorkloadPoint[];
  submissionTiming: SubmissionTimingPoint[];
};

const BAR_COLORS = [
  "bg-foreground",
  "bg-muted-foreground",
  "bg-zinc-500",
  "bg-zinc-600",
  "bg-zinc-700",
  "bg-zinc-800",
  "bg-zinc-900/80",
  "bg-zinc-900",
];

export function AnalyticsCharts({
  weeklyCompletions,
  zeroBacklogSeries,
  workloadByCourse,
  submissionTiming,
}: AnalyticsChartsProps) {
  const maxWeekly = Math.max(...weeklyCompletions.map((item) => item.completed), 1);
  const maxCourseCount = Math.max(...workloadByCourse.map((item) => item.count), 1);
  const totalTiming = submissionTiming.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard
          title="Weekly completions"
          description="Assignments cleared by proof-backed submission over the current week."
        >
          <div className="grid h-[320px] grid-cols-7 items-end gap-3">
            {weeklyCompletions.map((item, index) => (
              <div key={`${item.day}-${index}`} className="flex h-full flex-col justify-end">
                <div className="mb-2 text-center text-xs text-muted-foreground">
                  {item.completed}
                </div>
                <div
                  className="rounded-t-2xl bg-primary/85 transition-all"
                  style={{ height: `${Math.max((item.completed / maxWeekly) * 220, item.completed > 0 ? 16 : 8)}px` }}
                />
                <div className="mt-3 text-center text-xs text-muted-foreground">
                  {item.day}
                </div>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Zero-backlog streak"
          description="A filled marker means you finished that day with zero active backlog."
        >
          <div className="grid h-[320px] grid-cols-7 gap-3 sm:grid-cols-14">
            {zeroBacklogSeries.map((item, index) => (
              <div
                key={`${item.day}-${index}`}
                className={cn(
                  "flex flex-col items-center justify-center rounded-2xl border",
                  item.zero === 1 ? "border-border bg-card" : "bg-background",
                )}
              >
                <div
                  className={cn(
                    "mb-3 size-4 rounded-full",
                    item.zero === 1 ? "bg-foreground" : "bg-muted-foreground/25",
                  )}
                />
                <div className="text-xs font-medium">{item.day}</div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {item.zero === 1 ? "Zero" : "Open"}
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <ChartCard
          title="Workload by course"
          description="How many assignments are currently associated with each course."
        >
          <div className="space-y-4">
            {workloadByCourse.length > 0 ? (
              workloadByCourse.map((item, index) => (
                <div key={item.course}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{item.course}</span>
                    <span className="text-muted-foreground">{item.count}</span>
                  </div>
                  <div className="h-3 rounded-full bg-muted">
                    <div
                      className={cn("h-3 rounded-full", BAR_COLORS[index % BAR_COLORS.length])}
                      style={{ width: `${(item.count / maxCourseCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
                No course workload data yet.
              </div>
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Submission timing"
          description="How early submissions tend to happen before the deadline."
        >
          <div className="space-y-3">
            {submissionTiming.map((item, index) => {
              const percentage = totalTiming > 0 ? Math.round((item.count / totalTiming) * 100) : 0;

              return (
                <div key={item.bucket} className="rounded-2xl border bg-background p-4">
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{item.bucket}</span>
                    <span className="text-muted-foreground">
                      {item.count} {totalTiming > 0 ? `(${percentage}%)` : ""}
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-muted">
                    <div
                      className={cn("h-3 rounded-full", BAR_COLORS[index % BAR_COLORS.length])}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
