"use client";

import { AlertTriangle } from "lucide-react";

type ErrorStateProps = {
  title?: string;
  message?: string;
};

export function ErrorState({
  title = "Unable to load this section",
  message = "Please refresh and try again.",
}: ErrorStateProps) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-3xl border bg-card px-6 py-10 text-center">
      <div className="mb-4 rounded-2xl bg-background p-3 shadow-sm">
        <AlertTriangle className="h-6 w-6 text-foreground" />
      </div>
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
