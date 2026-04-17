"use client";

import { motion } from "framer-motion";

type MissionStatusProps = {
  pendingCount: number;
};

export function MissionStatus({ pendingCount }: MissionStatusProps) {
  const isZero = pendingCount === 0;

  return (
    <div className="flex items-center gap-3">
      <motion.div
        animate={
          isZero
            ? { scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }
            : { scale: 1, opacity: 1 }
        }
        transition={
          isZero
            ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
        className={[
          "h-3.5 w-3.5 rounded-full",
          isZero ? "bg-foreground" : "bg-muted-foreground",
        ].join(" ")}
      />
      <div>
        <p className="text-sm font-medium text-foreground">Mission Status</p>
        <p className="text-sm text-muted-foreground">
          {isZero ? "Zero backlog achieved" : "Pending assignments remain"}
        </p>
      </div>
    </div>
  );
}
