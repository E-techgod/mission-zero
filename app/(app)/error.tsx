"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function Error({
  error,
}: {
  error: Error & { digest?: string };
}) {
  return (
    <div className="py-8">
      <ErrorState
        title="This page couldn’t be loaded"
        message={error.message || "Please refresh and try again."}
      />
    </div>
  );
}