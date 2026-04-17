"use client";

import { useEffect, useMemo, useState } from "react";
import Confetti from "react-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { Trophy, Flame, Sparkles, CheckCircle2, Star } from "lucide-react";

type ZeroCelebrationProps = {
  pendingCount: number;
  zeroStreakDays: number;
  completedToday?: number;
};

const rewards = [
  {
    minStreak: 1,
    title: "Mission Zero",
    subtitle: "Backlog cleared. You’re in control.",
    icon: CheckCircle2,
  },
  {
    minStreak: 3,
    title: "Momentum Locked",
    subtitle: "Three zero days. This is becoming a system.",
    icon: Sparkles,
  },
  {
    minStreak: 7,
    title: "Streak Builder",
    subtitle: "Seven zero days. Serious consistency.",
    icon: Flame,
  },
  {
    minStreak: 14,
    title: "Execution Mode",
    subtitle: "Two straight weeks at zero.",
    icon: Star,
  },
  {
    minStreak: 30,
    title: "Unstoppable",
    subtitle: "A full month of zero backlog discipline.",
    icon: Trophy,
  },
];

function getReward(streak: number) {
  return [...rewards].reverse().find((r) => streak >= r.minStreak) ?? rewards[0];
}

export function ZeroCelebration({
  pendingCount,
  zeroStreakDays,
  completedToday = 0,
}: ZeroCelebrationProps) {
  const [showBurst, setShowBurst] = useState(false);
  const [previousPending, setPreviousPending] = useState<number | null>(null);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });
  const reward = useMemo(() => getReward(zeroStreakDays), [zeroStreakDays]);

  useEffect(() => {
    const update = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (previousPending !== null && previousPending > 0 && pendingCount === 0) {
      setShowBurst(true);
      const timer = setTimeout(() => setShowBurst(false), 5000);
      setPreviousPending(pendingCount);
      return () => clearTimeout(timer);
    }

    setPreviousPending(pendingCount);
  }, [pendingCount, previousPending]);

  if (pendingCount !== 0) return null;

  const Icon = reward.icon;

  return (
    <>
      {showBurst && windowSize.width > 0 && (
        <Confetti
          width={windowSize.width}
          height={windowSize.height}
          recycle={false}
          numberOfPieces={220}
          gravity={0.22}
        />
      )}

      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.35 }}
          className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-card via-background to-card p-6 shadow-sm"
        >
          <motion.div
            className="absolute inset-0 opacity-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            transition={{ duration: 0.5 }}
          >
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-zinc-700/30 blur-3xl" />
            <div className="absolute -bottom-8 left-0 h-24 w-24 rounded-full bg-zinc-800/30 blur-2xl" />
          </motion.div>

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-sm font-medium">
                <Icon className="h-4 w-4" />
                {reward.title}
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Pending count is zero
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{reward.subtitle}</p>

              <div className="mt-4 flex flex-wrap gap-3">
                <div className="rounded-2xl border bg-card px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Zero streak
                  </p>
                  <p className="text-xl font-semibold text-foreground">
                    {zeroStreakDays} day{zeroStreakDays === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="rounded-2xl border bg-card px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Completed today
                  </p>
                  <p className="text-xl font-semibold text-foreground">
                    {completedToday}
                  </p>
                </div>
              </div>
            </div>

            <motion.div
              initial={{ rotate: -8, scale: 0.9 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 14 }}
              className="hidden rounded-3xl border bg-card p-4 shadow-sm md:block"
            >
              <Icon className="h-12 w-12 text-foreground" />
            </motion.div>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
