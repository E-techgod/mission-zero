"use client";

import { motion } from "framer-motion";
import { StatusPill, type StatusPillStatus } from "@/components/ui/status-pill";

type AssignmentRowProps = {
  title: string;
  course: string;
  dueLabel: string;
  status: StatusPillStatus;
};

export function AssignmentRow({
  title,
  course,
  dueLabel,
  status,
}: AssignmentRowProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="flex items-center justify-between gap-4 rounded-2xl border bg-card px-4 py-4 transition-shadow hover:shadow-sm"
    >
      <div className="min-w-0">
        <p className="truncate font-medium text-foreground">{title}</p>
        <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          <span>{course}</span>
          <span>&bull;</span>
          <span>{dueLabel}</span>
        </div>
      </div>

      <div className="shrink-0">
        <StatusPill status={status} />
      </div>
    </motion.div>
  );
}
