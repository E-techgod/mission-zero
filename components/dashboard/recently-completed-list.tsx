import Link from "next/link";
import type { Route } from "next";
import { AssignmentRow } from "@/components/assignments/assignment-row";
import { CheckCircle2 } from "lucide-react";
import { StateCard } from "@/components/ui/state-card";
import type { AssignmentRowItem } from "@/lib/types";

type RecentlyCompletedListProps = {
  items: AssignmentRowItem[];
};

export function RecentlyCompletedList({
  items,
}: RecentlyCompletedListProps) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold tracking-tight">
            Recently completed
          </h3>
          <p className="text-sm text-muted-foreground">
            Cleared by proof upload.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-foreground" />
          Submitted
        </div>
      </div>

      <div className="mt-5">
        <StateCard
          isLoading={false}
          error={null}
          isEmpty={items.length === 0}
          emptyTitle="Nothing completed yet"
          emptyDescription="Once proof-backed submissions come in, they’ll appear here."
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
