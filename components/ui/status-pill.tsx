import clsx from "clsx";

export type StatusPillStatus =
  | "pending"
  | "completed"
  | "late"
  | "due-today"
  | "missing-proof";

type StatusPillProps = {
  status: StatusPillStatus;
};

const styles: Record<StatusPillStatus, string> = {
  pending: "bg-muted/60 text-foreground ring-border",
  completed: "bg-card text-foreground ring-border",
  late: "bg-card text-foreground ring-border",
  "due-today": "bg-card text-muted-foreground ring-border",
  "missing-proof": "bg-card text-muted-foreground ring-border",
};

const labels: Record<StatusPillStatus, string> = {
  pending: "Pending",
  completed: "Completed",
  late: "Late",
  "due-today": "Due Today",
  "missing-proof": "Missing Proof",
};

export function StatusPill({ status }: StatusPillProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        styles[status]
      )}
    >
      {labels[status]}
    </span>
  );
}
