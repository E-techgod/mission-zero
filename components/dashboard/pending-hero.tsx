"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Clock3, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

type PendingHeroProps = {
  pendingCount: number;
  dueTodayCount: number;
  overdueCount: number;
  nextUrgentTask?: {
    id: string;
    title: string;
    course: string;
    dueDate: string;
  } | null;
};

export function PendingHero({
  pendingCount,
  dueTodayCount,
  overdueCount,
  nextUrgentTask,
}: PendingHeroProps) {
  const headline =
    pendingCount === 0
      ? "You’re at zero."
      : pendingCount === 1
        ? "One task stands between you and zero."
        : `${pendingCount} tasks stand between you and zero.`;

  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="overflow-hidden rounded-[2rem] border bg-card shadow-sm"
    >
      <div className="grid gap-6 p-6 md:grid-cols-[1.4fr_.8fr] md:p-8">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
            <Upload className="size-3.5" />
            Completion requires proof upload
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight md:text-4xl">
              {headline}
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
              Mission Zero only clears work when proof is uploaded, so your list
              reflects what is actually done.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/assignments">
                View assignments
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>

            <Button variant="outline" asChild>
              <Link href="/zero">Open Zero Mode</Link>
            </Button>
          </div>
        </div>

        <div className="rounded-[1.75rem] border bg-background p-5">
          <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-1">
            <div className="rounded-2xl border p-4">
              <p className="text-xs text-muted-foreground">Pending</p>
              <p className="mt-2 text-2xl font-semibold">{pendingCount}</p>
            </div>

            <div className="rounded-2xl border p-4">
              <p className="text-xs text-muted-foreground">Due today</p>
              <p className="mt-2 text-2xl font-semibold">{dueTodayCount}</p>
            </div>

            <div className="rounded-2xl border p-4">
              <p className="text-xs text-muted-foreground">Overdue</p>
              <p className="mt-2 text-2xl font-semibold">{overdueCount}</p>
            </div>
          </div>

          {nextUrgentTask ? (
            <div className="mt-4 rounded-2xl border border-primary/15 bg-primary/5 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock3 className="size-3.5" />
                Next urgent task
              </div>
              <p className="mt-2 line-clamp-1 text-sm font-semibold">
                {nextUrgentTask.title}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {nextUrgentTask.course} · Due {nextUrgentTask.dueDate}
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
              No urgent task queued.
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
