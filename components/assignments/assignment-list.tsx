import Link from "next/link";
import { AssignmentRow } from "@/components/assignments/assignment-row";
import type { StatusPillStatus } from "@/components/ui/status-pill";

export type AssignmentListItem = {
  id: string;
  title: string;
  course: string;
  dueAt: string;
  status: "pending" | "needs_proof" | "submitted" | "overdue";
  priority: "low" | "medium" | "high";
};

function formatDue(iso: string) {
  return new Date(iso).toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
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

function toRowStatus(item: AssignmentListItem): StatusPillStatus {
  if (item.status === "submitted") return "completed";
  if (item.status === "overdue") return "late";
  if (item.status === "needs_proof") return "missing-proof";
  if (isDueToday(item.dueAt)) return "due-today";
  return "pending";
}

export function AssignmentList({ items }: { items: AssignmentListItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed bg-card p-8 text-sm text-muted-foreground">
        No assignments yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Link key={item.id} href={`/assignments/${item.id}`}>
          <AssignmentRow
            title={item.title}
            course={item.course}
            dueLabel={`Due ${formatDue(item.dueAt)}`}
            status={toRowStatus(item)}
          />
        </Link>
      ))}
    </div>
  );
}
