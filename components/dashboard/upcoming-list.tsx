import Link from "next/link";
import type { Route } from "next";
import { AssignmentRow } from "@/components/assignments/assignment-row";
import { CalendarClock } from "lucide-react";
import { StateCard } from "@/components/ui/state-card";
import type { AssignmentRowItem } from "@/lib/types";

type UpcomingListProps = {
  items: AssignmentRowItem[];
};

export function UpcomingList({ items }: UpcomingListProps) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold tracking-tight">Upcoming</h3>
          <p className="text-sm text-muted-foreground">
            What needs attention next.
          </p>
        </div>

        <Link
          href="/assignments"
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          View all
        </Link>
      </div>

      <div className="mt-5">
        <StateCard
          isLoading={false}
          error={null}
          isEmpty={items.length === 0}
          emptyTitle="Nothing upcoming"
          emptyDescription="You’ve got breathing room right now."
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
