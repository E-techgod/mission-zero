type AnalyticsSummaryCardsProps = {
  weekCompleted: number;
  currentStreak: number;
  avgDaysEarly: number | null;
  busiestCourse: string | null;
};

export function AnalyticsSummaryCards({
  weekCompleted,
  currentStreak,
  avgDaysEarly,
  busiestCourse,
}: AnalyticsSummaryCardsProps) {
  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-3xl border bg-card p-5 shadow-sm">
        <p className="text-sm text-muted-foreground">Completed this week</p>
        <p className="mt-2 text-4xl font-semibold">{weekCompleted}</p>
      </div>

      <div className="rounded-3xl border bg-card p-5 shadow-sm">
        <p className="text-sm text-muted-foreground">Zero-backlog streak</p>
        <p className="mt-2 text-4xl font-semibold">{currentStreak}</p>
      </div>

      <div className="rounded-3xl border bg-card p-5 shadow-sm">
        <p className="text-sm text-muted-foreground">Average days early</p>
        <p className="mt-2 text-4xl font-semibold">
          {avgDaysEarly === null ? "—" : avgDaysEarly}
        </p>
      </div>

      <div className="rounded-3xl border bg-card p-5 shadow-sm">
        <p className="text-sm text-muted-foreground">Busiest course</p>
        <p className="mt-2 truncate text-2xl font-semibold">
          {busiestCourse ?? "—"}
        </p>
      </div>
    </section>
  );
}
