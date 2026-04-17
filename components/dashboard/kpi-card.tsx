"use client";

import { motion, animate, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";

type KpiCardProps = {
  label: string;
  value: number;
  helper?: string;
  emphasize?: boolean;
};

export function KpiCard({ label, value, helper, emphasize = false }: KpiCardProps) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest));

  useEffect(() => {
    const controls = animate(count, value, { duration: 0.8 });
    return () => controls.stop();
  }, [count, value]);

  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={[
        "rounded-3xl border p-5 shadow-sm",
        emphasize
          ? "bg-card text-foreground"
          : "bg-card text-foreground",
      ].join(" ")}
    >
      <p
        className={[
          "text-sm",
          emphasize ? "text-muted-foreground" : "text-muted-foreground",
        ].join(" ")}
      >
        {label}
      </p>

      <motion.p className="mt-2 text-4xl font-bold tracking-tight">
        {rounded}
      </motion.p>

      {helper ? (
        <p
          className={[
            "mt-2 text-sm",
            emphasize ? "text-muted-foreground" : "text-muted-foreground",
          ].join(" ")}
        >
          {helper}
        </p>
      ) : null}
    </motion.div>
  );
}
