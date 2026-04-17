import { Bell, Search } from "lucide-react";
import { MobileNav } from "@/components/app-shell/mobile-nav";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

type AppHeaderProps = {
  userEmail?: string | null;
};

export function AppHeader({ userEmail }: AppHeaderProps) {
  const initials =
    userEmail?.slice(0, 2).toUpperCase() ??
    "MZ";

  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 md:px-6">
        <MobileNav />

        <div className="hidden min-w-[240px] items-center gap-2 rounded-2xl border bg-background px-3 py-2 md:flex">
          <Search className="size-4 text-muted-foreground" />
          <input
            aria-label="Search assignments"
            placeholder="Search assignments, classes, due dates..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Notifications">
            <Bell className="size-4" />
          </Button>

          <div className="hidden text-right md:block">
            <p className="text-sm font-medium">Welcome back</p>
            <p className="max-w-[220px] truncate text-xs text-muted-foreground">
              {userEmail ?? "Signed in"}
            </p>
          </div>

          <Avatar className="size-9">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}