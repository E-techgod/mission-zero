import { cn } from "@/lib/utils";

type AssignmentStatus = "pending" | "needs_proof" | "submitted" | "overdue";

const statusStyles: Record<AssignmentStatus, string> = {
  pending: "bg-muted/60 text-foreground border-border",
  needs_proof: "bg-card text-muted-foreground border-border",
  submitted: "bg-card text-foreground border-border",
  overdue: "bg-card text-foreground border-border",
};

const statusLabels: Record<AssignmentStatus, string> = {
  pending: "Pending",
  needs_proof: "Needs Proof",
  submitted: "Submitted",
  overdue: "Overdue",
};

export function StatusBadge({ status }: { status: AssignmentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        statusStyles[status],
      )}
    >
      {statusLabels[status]}
    </span>
  );
}
