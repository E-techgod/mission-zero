"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { APP_NAV_LINKS } from "@/components/app-shell/nav-links";
import { cn } from "@/lib/utils";

type AppSidebarProps = {
  className?: string;
};

export function AppSidebar({ className }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "hidden h-screen w-72 shrink-0 border-r bg-background/80 backdrop-blur md:sticky md:top-0 md:flex md:flex-col",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b px-6 py-5">
        <div className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
          <span className="text-sm font-bold">MZ</span>
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Mission Zero</p>
          <p className="truncate text-xs text-muted-foreground">
            Student productivity
          </p>
        </div>
      </div>

      <div className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {APP_NAV_LINKS.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                {isActive ? (
                  <motion.div
                    layoutId="active-sidebar-pill"
                    className="absolute inset-0 rounded-2xl border border-border/60 bg-muted"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                ) : null}

                <span className="relative z-10">
                  <Icon className="size-4" />
                </span>
                <span className="relative z-10 font-medium">{item.title}</span>

                {item.badge ? (
                  <span className="relative z-10 ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t px-4 py-4">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-sm font-medium">Zero Mode</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Finish tasks by uploading proof, not by checking boxes.
          </p>
        </div>
      </div>
    </aside>
  );
}