import { Flame, Sparkles, Trophy, Star } from "lucide-react";

type StreakBadgeProps = {
  days: number;
};

function getBadge(days: number) {
  if (days >= 30) return { label: "30 Day Zero", icon: Trophy };
  if (days >= 14) return { label: "14 Day Zero", icon: Star };
  if (days >= 7) return { label: "7 Day Zero", icon: Flame };
  if (days >= 3) return { label: "3 Day Zero", icon: Sparkles };
  return { label: "Start the Streak", icon: Sparkles };
}

export function StreakBadge({ days }: StreakBadgeProps) {
  const badge = getBadge(days);
  const Icon = badge.icon;

  return (
    <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm font-medium shadow-sm">
      <Icon className="h-4 w-4 text-foreground" />
      <span>{badge.label}</span>
      <span className="text-muted-foreground">· {days}d</span>
    </div>
  );
}
