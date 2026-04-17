type SkeletonCardProps = {
  rows?: number;
};

export function SkeletonCard({ rows = 3 }: SkeletonCardProps) {
  return (
    <div className="animate-pulse rounded-3xl border bg-card p-6 shadow-sm">
      <div className="h-5 w-40 rounded bg-muted" />
      <div className="mt-2 h-4 w-64 rounded bg-muted/80" />

      <div className="mt-6 space-y-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border p-4"
          >
            <div className="h-4 w-48 rounded bg-muted" />
            <div className="mt-3 h-3 w-32 rounded bg-muted/80" />
          </div>
        ))}
      </div>
    </div>
  );
}
