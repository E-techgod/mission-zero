import Link from "next/link";
import { CalendarDays, FileText, Pencil, Trash2 } from "lucide-react";
import { deleteAssignmentAction } from "@/app/(app)/assignments/actions";
import { StatusBadge } from "@/components/assignments/status-badge";
import { Button } from "@/components/ui/button";

type AssignmentDetailCardProps = {
  assignment: {
    id: string;
    title: string;
    course: string;
    description: string | null;
    due_at: string;
    priority: "low" | "medium" | "high";
    status: "pending" | "needs_proof" | "submitted" | "overdue";
    proof_required: boolean;
    submitted_at: string | null;
    created_at: string;
  };
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AssignmentDetailCard({
  assignment,
}: AssignmentDetailCardProps) {
  const deleteAction = deleteAssignmentAction.bind(null, assignment.id);

  return (
    <div className="rounded-[2rem] border bg-card p-6 shadow-sm md:p-8">
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {assignment.title}
            </h1>
            <StatusBadge status={assignment.status} />
          </div>

          <p className="mt-2 text-sm text-muted-foreground">{assignment.course}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/assignments/${assignment.id}/edit`}>
              <Pencil className="mr-2 size-4" />
              Edit
            </Link>
          </Button>

          <form action={deleteAction}>
            <Button variant="outline" type="submit">
              <Trash2 className="mr-2 size-4" />
              Delete
            </Button>
          </form>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border bg-background p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <CalendarDays className="size-4" />
            Due
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {formatDate(assignment.due_at)}
          </p>
        </div>

        <div className="rounded-2xl border bg-background p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <FileText className="size-4" />
            Priority
          </div>
          <p className="mt-2 text-sm capitalize text-muted-foreground">
            {assignment.priority}
          </p>
        </div>

        <div className="rounded-2xl border bg-background p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <FileText className="size-4" />
            Submitted
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {formatDate(assignment.submitted_at)}
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border bg-background p-5">
        <p className="text-sm font-medium">Description</p>
        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
          {assignment.description || "No description provided."}
        </p>
      </div>

      <div className="mt-6 rounded-2xl border bg-background p-5">
        <p className="text-sm font-medium">Mission Zero completion rule</p>
        <p className="mt-2 text-sm text-muted-foreground">
          This assignment is only truly cleared when proof is uploaded. Manual
          editing does not mark it as submitted.
        </p>
      </div>
    </div>
  );
}