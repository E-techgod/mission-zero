import { PageShell } from "@/components/app-shell/page-shell";

export default function SettingsPage() {
  return (
    <PageShell
      title="Settings"
      description="Manage your account, preferences, and connected services."
    >
      <div className="rounded-3xl border bg-card p-6 shadow-sm">
        <p className="text-sm text-muted-foreground">
          Account and app settings go here.
        </p>
      </div>
    </PageShell>
  );
}