import { deleteUploadAction } from "@/app/(app)/assignments/[id]/actions";
import { Button } from "@/components/ui/button";

type ProofUploadListProps = {
  assignmentId: string;
  items: Array<{
    id: string;
    file_name: string;
    file_size: number;
    mime_type: string;
    uploaded_at: string | null;
    status: "uploading" | "uploaded" | "failed";
  }>;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ProofUploadList({
  assignmentId,
  items,
}: ProofUploadListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
        No proof uploaded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const deleteAction = deleteUploadAction.bind(
          null,
          item.id,
          assignmentId,
        );

        return (
          <div
            key={item.id}
            className="flex items-center justify-between gap-4 rounded-3xl border bg-card p-4"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{item.file_name}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatBytes(item.file_size)} · {item.mime_type} · Uploaded{" "}
                {formatDate(item.uploaded_at)}
              </p>
            </div>

            <form action={deleteAction}>
              <Button type="submit" variant="outline" size="sm">
                Remove
              </Button>
            </form>
          </div>
        );
      })}
    </div>
  );
}