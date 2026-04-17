import type { Route } from "next";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  CheckSquare,
  Gauge,
  Settings,
  Target,
} from "lucide-react";

export type AppNavItem = {
  title: string;
  href: Route;
  icon: LucideIcon;
  badge?: string;
};

export const APP_NAV_LINKS: AppNavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: Gauge,
  },
  {
    title: "Assignments",
    href: "/assignments",
    icon: CheckSquare,
  },
  {
    title: "Zero",
    href: "/zero",
    icon: Target,
  },
  {
    title: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
  },
];
