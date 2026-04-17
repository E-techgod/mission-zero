import { ReactNode } from "react";
import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { SkeletonCard } from "./skeleton-card";

type StateCardProps = {
  isLoading?: boolean;
  error?: string | null;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  loadingRows?: number;
  children: ReactNode;
};

export function StateCard({
  isLoading,
  error,
  isEmpty,
  emptyTitle = "Nothing here yet",
  emptyDescription = "There’s no data to show right now.",
  emptyAction,
  loadingRows = 3,
  children,
}: StateCardProps) {
  if (isLoading) {
    return <SkeletonCard rows={loadingRows} />;
  }

  if (error) {
    return <ErrorState title="Something went wrong" message={error} />;
  }

  if (isEmpty) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return <>{children}</>;
}