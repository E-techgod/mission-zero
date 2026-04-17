import Link from "next/link";
import type { Route } from "next";
import { AlertTriangle } from "lucide-react";
import { AssignmentRow } from "@/components/assignments/assignment-row";
import { StateCard } from "@/components/ui/state-card";
import type { AssignmentRowItem } from "@/lib/types";

type LateListProps = {
  items: AssignmentRowItem[];
};

export function LateList({ items }: LateListProps) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-2xl border bg-background text-foreground">
          <AlertTriangle className="size-4" />
        </div>

        <div>
          <h3 className="text-lg font-semibold tracking-tight">Late</h3>
          <p className="text-sm text-muted-foreground">
            Assignments already past due.
          </p>
        </div>
      </div>

      <div className="mt-5">
        <StateCard
          isLoading={false}
          error={null}
          isEmpty={items.length === 0}
          emptyTitle="Nothing is overdue"
          emptyDescription="You’re clear on urgent work right now."
        >
          <div className="space-y-3">
            {items.map((item) => (
              <Link
                key={item.id}
                href={`/assignments/${item.id}` as Route}
                className="block"
              >
                <AssignmentRow
                  title={item.title}
                  course={item.course}
                  dueLabel={item.dueLabel}
                  status={item.status}
                />
              </Link>
            ))}
          </div>
        </StateCard>
      </div>
    </section>
  );
}
