import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Clock3,
  FileUp,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { AssignmentRow } from "@/components/assignments/assignment-row";
import { PageShell } from "@/components/app-shell/page-shell";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

type AssignmentRecord = {
  id: string;
  title: string;
  course: string;
  due_at: string;
  status: "pending" | "needs_proof" | "submitted" | "overdue";
  priority: "low" | "medium" | "high";
  description: string | null;
  submitted_at: string | null;
};

type UploadRow = {
  id: string;
  assignment_id: string;
  status: "uploading" | "uploaded" | "failed";
};

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDue(iso: string) {
  const date = new Date(iso);
  const now = new Date();

  if (isSameDay(date, now)) {
    return `Today, ${date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    })}`;
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (isSameDay(date, tomorrow)) {
    return `Tomorrow, ${date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    })}`;
  }

  return date.toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isDueToday(iso: string) {
  return isSameDay(new Date(iso), new Date());
}

function getMinutesUntilDue(iso: string) {
  const diffMs = new Date(iso).getTime() - Date.now();
  return Math.floor(diffMs / (1000 * 60));
}

function hasUploadedProof(
  assignmentId: string,
  uploadsByAssignment: Map<string, UploadRow[]>,
) {
  const uploads = uploadsByAssignment.get(assignmentId) ?? [];
  return uploads.some((upload) => upload.status === "uploaded");
}

function computeQuickWinScore(assignment: AssignmentRecord) {
  let score = 0;

  if (assignment.priority === "low") score += 3;
  if (assignment.priority === "medium") score += 2;
  if (assignment.priority === "high") score += 0;

  if (!assignment.description || assignment.description.trim().length < 120) {
    score += 2;
  }

  const minutesUntilDue = getMinutesUntilDue(assignment.due_at);

  if (minutesUntilDue > 24 * 60) score += 2;
  if (minutesUntilDue > 3 * 24 * 60) score += 2;

  return score;
}

function ZeroSection({
  title,
  description,
  icon,
  items,
  emptyMessage,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  items: Array<{
    id: string;
    title: string;
    course: string;
    dueLabel: string;
    status: "pending" | "completed" | "late" | "due-today" | "missing-proof";
    hint: string;
  }>;
  emptyMessage: string;
}) {
  return (
    <section className="rounded-[2rem] border bg-card p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex size-12 items-center justify-center rounded-2xl border bg-background">
          {icon}
        </div>

        <div>
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {items.length > 0 ? (
          items.map((item) => (
            <Link
              key={item.id}
              href={`/assignments/${item.id}`}
              className="block"
            >
              <AssignmentRow
                title={item.title}
                course={item.course}
                dueLabel={`${item.dueLabel} · ${item.hint}`}
                status={item.status}
              />
            </Link>
          ))
        ) : (
          <div className="rounded-3xl border border-dashed p-6 text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        )}
      </div>
    </section>
  );
}

export default async function ZeroPage() {
  const supabase = await createClient();

  const [assignmentsResult, uploadsResult] = await Promise.all([
    supabase
      .from("assignments")
      .select(
        "id, title, course, due_at, status, priority, description, submitted_at",
      )
      .order("due_at", { ascending: true }),
    supabase
      .from("uploads")
      .select("id, assignment_id, status")
      .order("uploaded_at", { ascending: false }),
  ]);

  const assignments = (assignmentsResult.data ?? []) as AssignmentRecord[];
  const uploads = (uploadsResult.data ?? []) as UploadRow[];

  const activeAssignments = assignments.filter(
    (assignment) => assignment.status !== "submitted" && !assignment.submitted_at,
  );

  const uploadsByAssignment = new Map<string, UploadRow[]>();
  for (const upload of uploads) {
    const current = uploadsByAssignment.get(upload.assignment_id) ?? [];
    current.push(upload);
    uploadsByAssignment.set(upload.assignment_id, current);
  }

  const overdueItems = activeAssignments
    .filter((assignment) => {
      const due = new Date(assignment.due_at);
      return due.getTime() < Date.now();
    })
    .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
    .map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      course: assignment.course,
      dueLabel: formatDue(assignment.due_at),
      status: "late" as const,
      hint: "Highest priority: already late",
    }));

  const dueTodayItems = activeAssignments
    .filter((assignment) => isDueToday(assignment.due_at))
    .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
    .map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      course: assignment.course,
      dueLabel: formatDue(assignment.due_at),
      status: "due-today" as const,
      hint: "Due today: clear before midnight",
    }));

  const quickWinItems = activeAssignments
    .filter((assignment) => !isDueToday(assignment.due_at))
    .filter((assignment) => new Date(assignment.due_at).getTime() > Date.now())
    .sort((a, b) => computeQuickWinScore(b) - computeQuickWinScore(a))
    .slice(0, 5)
    .map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      course: assignment.course,
      dueLabel: formatDue(assignment.due_at),
      status: "pending" as const,
      hint:
        assignment.priority === "low"
          ? "Quick win: lower-pressure task"
          : "Quick win: likely fast to clear",
    }));

  const missingUploadItems = activeAssignments
    .filter((assignment) => !hasUploadedProof(assignment.id, uploadsByAssignment))
    .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
    .map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      course: assignment.course,
      dueLabel: formatDue(assignment.due_at),
      status: "missing-proof" as const,
      hint: "No proof uploaded yet",
    }));

  const backlogCount = activeAssignments.length;
  const overdueCount = overdueItems.length;
  const dueTodayCount = dueTodayItems.length;
  const missingUploadsCount = missingUploadItems.length;

  return (
    <PageShell
      title="Zero"
      description="Work in the order that gets you back to zero fastest."
    >
      <div className="space-y-6">
        <section className="overflow-hidden rounded-[2rem] border bg-card shadow-sm">
          <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_.9fr] md:p-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
                <Sparkles className="size-3.5" />
                Mission Zero prioritization
              </div>

              <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
                Clear the backlog in the smartest order.
              </h1>

              <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
                Start with anything overdue, then finish what is due today, then
                knock out fast wins, and finally close assignments that are only
                waiting on proof upload.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/assignments">View all assignments</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/dashboard">Back to dashboard</Link>
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-2">
              <div className="rounded-3xl border bg-background p-5">
                <p className="text-sm text-muted-foreground">Active backlog</p>
                <p className="mt-2 text-4xl font-semibold">{backlogCount}</p>
              </div>

              <div className="rounded-3xl border bg-background p-5">
                <p className="text-sm text-muted-foreground">Overdue</p>
                <p className="mt-2 text-4xl font-semibold">{overdueCount}</p>
              </div>

              <div className="rounded-3xl border bg-background p-5">
                <p className="text-sm text-muted-foreground">Due today</p>
                <p className="mt-2 text-4xl font-semibold">{dueTodayCount}</p>
              </div>

              <div className="rounded-3xl border bg-background p-5">
                <p className="text-sm text-muted-foreground">Missing uploads</p>
                <p className="mt-2 text-4xl font-semibold">{missingUploadsCount}</p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <ZeroSection
            title="1. Overdue first"
            description="These are already late. Clear these before anything else."
            icon={<AlertTriangle className="size-5" />}
            items={overdueItems}
            emptyMessage="No overdue assignments. Good."
          />

          <ZeroSection
            title="2. Due today"
            description="These can become overdue by the end of the day."
            icon={<Clock3 className="size-5" />}
            items={dueTodayItems}
            emptyMessage="Nothing due today."
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <ZeroSection
            title="3. Quick wins"
            description="Lower-friction tasks you can clear fast to shrink the number."
            icon={<Zap className="size-5" />}
            items={quickWinItems}
            emptyMessage="No quick wins identified right now."
          />

          <ZeroSection
            title="4. Missing uploads"
            description="These assignments still need proof attached before they truly count as done."
            icon={<FileUp className="size-5" />}
            items={missingUploadItems}
            emptyMessage="Every active assignment already has proof attached."
          />
        </div>

        <section className="rounded-[2rem] border bg-card p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl border bg-background">
              <Target className="size-5" />
            </div>

            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                Recommended order
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Follow this sequence to get the pending number down as fast as possible.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-4">
            <div className="rounded-3xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">Step 1</p>
              <p className="mt-2 text-sm font-semibold">Fix overdue items</p>
            </div>
            <div className="rounded-3xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">Step 2</p>
              <p className="mt-2 text-sm font-semibold">Finish due-today work</p>
            </div>
            <div className="rounded-3xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">Step 3</p>
              <p className="mt-2 text-sm font-semibold">Clear quick wins</p>
            </div>
            <div className="rounded-3xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">Step 4</p>
              <p className="mt-2 text-sm font-semibold">Upload missing proof</p>
            </div>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
