"use client";

import { type ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";

export function AnimatedButton({
  children,
  className,
  type = "button",
  ...props
}: HTMLMotionProps<"button"> & { children: ReactNode }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className={
        className ??
        "rounded-2xl bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm"
      }
      type={type}
      {...props}
    >
      {children}
    </motion.button>
  );
}
