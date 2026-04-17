"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { UploadCloud, FileText, AlertTriangle, Loader2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveUploadMetadataAction } from "@/app/(app)/assignments/[id]/actions";

type ProofUploadDropzoneProps = {
  assignmentId: string;
  userId: string;
  maxFileSizeMb?: number;
  acceptedTypes?: string[];
};

type UploadPhase =
  | "idle"
  | "dragging"
  | "uploading"
  | "success"
  | "error";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ProofUploadDropzone({
  assignmentId,
  userId,
  maxFileSizeMb = 10,
  acceptedTypes = [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
  ],
}: ProofUploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [phase, setPhase] = useState<UploadPhase>("idle");
  const [message, setMessage] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const acceptAttr = useMemo(() => acceptedTypes.join(","), [acceptedTypes]);

  function openFilePicker() {
    inputRef.current?.click();
  }

  function validateFile(file: File) {
    if (!acceptedTypes.includes(file.type)) {
      return "Unsupported file type.";
    }

    const maxBytes = maxFileSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      return `File must be ${maxFileSizeMb}MB or smaller.`;
    }

    return null;
  }

  async function handleFile(file: File) {
    const validationError = validateFile(file);

    if (validationError) {
      setPhase("error");
      setMessage(validationError);
      return;
    }

    try {
      setPhase("uploading");
      setMessage(`Uploading ${file.name}...`);

      const supabase = getSupabaseBrowserClient();

      const sanitizedName = file.name.replace(/\s+/g, "-").toLowerCase();
      const extension = sanitizedName.includes(".")
        ? sanitizedName.split(".").pop()
        : "bin";

      const storagePath =
        `${userId}/${assignmentId}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("assignment-proofs")
        .upload(storagePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      startTransition(async () => {
        const result = await saveUploadMetadataAction({
          assignmentId,
          fileName: file.name,
          filePath: storagePath,
          fileSize: file.size,
          mimeType: file.type,
          bucketName: "assignment-proofs",
        });

        if (!result.success) {
          setPhase("error");
          setMessage(result.message ?? "Failed to save upload metadata.");
          return;
        }

        setPhase("success");
        setMessage(`${file.name} uploaded successfully.`);
      });
    } catch (error) {
      setPhase("error");
      setMessage(
        error instanceof Error ? error.message : "Upload failed unexpectedly.",
      );
    }
  }

  async function onInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    await handleFile(file);
    event.currentTarget.value = "";
  }

  async function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setPhase("idle");

    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    await handleFile(file);
  }

  function onDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (phase !== "uploading") {
      setPhase("dragging");
    }
  }

  function onDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (phase !== "uploading") {
      setPhase("idle");
    }
  }

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={openFilePicker}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openFilePicker();
          }
        }}
        className={cn(
          "rounded-[2rem] border border-dashed bg-card p-8 text-center transition-colors",
          phase === "dragging" && "border-primary bg-primary/5",
          phase === "uploading" && "opacity-80",
          phase === "error" && "border-border bg-card/90",
          phase === "success" && "border-border bg-card/90",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptAttr}
          className="hidden"
          onChange={onInputChange}
        />

        <div className="mx-auto flex max-w-md flex-col items-center">
          <div className="flex size-14 items-center justify-center rounded-3xl border bg-background">
            {phase === "uploading" || isPending ? (
              <Loader2 className="size-6 animate-spin" />
            ) : phase === "error" ? (
              <AlertTriangle className="size-6" />
            ) : (
              <UploadCloud className="size-6" />
            )}
          </div>

          <h3 className="mt-4 text-lg font-semibold">Upload proof</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Drag and drop a file here, or click to browse.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            PDF, PNG, JPG, or WEBP · up to {maxFileSizeMb}MB
          </p>

          {phase === "success" ? (
            <div className="mt-4 rounded-2xl border bg-background px-4 py-3 text-sm text-foreground">
              Proof uploaded. Assignment moved to completed.
            </div>
          ) : message ? (
            <div className="mt-4 rounded-2xl border bg-background px-4 py-3 text-sm">
              {message}
            </div>
          ) : null}

          <div className="mt-5">
            <Button
              type="button"
              variant="outline"
              disabled={phase === "uploading" || isPending}
            >
              <FileText className="mr-2 size-4" />
              Choose file
            </Button>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Once the file is uploaded and metadata is saved, the assignment status
        will transition automatically based on your database rules.
      </p>
    </div>
  );
}
