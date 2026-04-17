import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PageShell } from "@/components/app-shell/page-shell";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { LateList } from "@/components/dashboard/late-list";
import { MissionStatus } from "@/components/dashboard/mission-status";
import { PendingHero } from "@/components/dashboard/pending-hero";
import { RecentlyCompletedList } from "@/components/dashboard/recently-completed-list";
import { StreakBadge } from "@/components/dashboard/streak-badge";
import { UpcomingList } from "@/components/dashboard/upcoming-list";
import { ZeroCelebration } from "@/components/dashboard/zero-celebration";
import { getDashboardData } from "@/lib/dashboard/queries";

export default async function DashboardPage() {
  const data = await getDashboardData();

  const pendingCount = data.pendingCount ?? 0;
  const overdueCount = data.overdueCount ?? 0;
  const dueTodayCount = data.dueTodayCount ?? 0;
  const dueThisWeekCount = data.dueThisWeekCount ?? 0;
  const completedThisWeek = data.completedThisWeek ?? 0;
  const completedToday = data.completedToday ?? 0;
  const zeroStreakDays = data.zeroStreakDays ?? 0;
  const upcomingItems = data.upcomingItems ?? [];
  const overdueItems = data.overdueItems ?? [];
  const recentItems = data.recentItems ?? [];
  const nextUrgentTask = data.nextUrgentTask ?? null;
  const isZero = pendingCount === 0;

  return (
    <PageShell
      title="Dashboard"
      description="See what still needs proof, what is late, and how close you are to zero."
    >
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="mt-1 text-muted-foreground">
              Finish work. Upload proof. Keep pending at zero.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <MissionStatus pendingCount={pendingCount} />
            <StreakBadge days={zeroStreakDays} />
            <Link
              href="/assignments/new"
              className="inline-flex items-center rounded-2xl bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              New assignment
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </div>
        </div>

        {isZero ? (
          <ZeroCelebration
            pendingCount={pendingCount}
            zeroStreakDays={zeroStreakDays}
            completedToday={completedToday}
          />
        ) : (
          <PendingHero
            pendingCount={pendingCount}
            dueTodayCount={dueTodayCount}
            overdueCount={overdueCount}
            nextUrgentTask={nextUrgentTask}
          />
        )}

        <div className="grid gap-4 md:grid-cols-3">
          <KpiCard
            label="Pending Assignments"
            value={pendingCount}
            helper={pendingCount === 0 ? "Mission Zero achieved" : "Your primary focus"}
            emphasize
          />

          <KpiCard
            label="Overdue"
            value={overdueCount}
            helper="Needs immediate attention"
          />

          <KpiCard
            label="Completed This Week"
            value={completedThisWeek}
            helper="Proof-backed completions only"
          />
        </div>

        <section className="grid gap-4 xl:grid-cols-3">
          <div className="rounded-[2rem] border bg-card p-6 shadow-sm">
            <p className="text-sm font-medium text-muted-foreground">Due today</p>
            <p className="mt-3 text-5xl font-semibold tracking-tight">
              {dueTodayCount}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Closest deadline pressure right now.
            </p>
          </div>

          <div className="rounded-[2rem] border bg-card p-6 shadow-sm">
            <p className="text-sm font-medium text-muted-foreground">Due this week</p>
            <p className="mt-3 text-5xl font-semibold tracking-tight">
              {dueThisWeekCount}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Upcoming assignments you can clear before they get urgent.
            </p>
          </div>

          <div className="rounded-[2rem] border bg-card p-6 shadow-sm">
            <p className="text-sm font-medium text-muted-foreground">Current streak</p>
            <p className="mt-3 text-5xl font-semibold tracking-tight">
              {zeroStreakDays}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Consecutive zero-backlog days.
            </p>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <UpcomingList items={upcomingItems} />
          <LateList items={overdueItems} />
        </div>

        <RecentlyCompletedList items={recentItems} />
      </div>
    </PageShell>
  );
}
