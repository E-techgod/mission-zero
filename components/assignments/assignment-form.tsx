"use client";

import { useActionState, useMemo } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle, Save } from "lucide-react";
import type { AssignmentActionState } from "@/app/(app)/assignments/actions";
import { Button } from "@/components/ui/button";

type FormMode = "create" | "edit";

type AssignmentFormProps = {
  mode: FormMode;
  action: (
    state: AssignmentActionState,
    formData: FormData,
  ) => Promise<AssignmentActionState>;
  initialValues?: {
    title?: string;
    course?: string;
    description?: string | null;
    dueAt?: string;
    priority?: "low" | "medium" | "high";
    status?: "pending" | "needs_proof" | "submitted" | "overdue";
    proofRequired?: boolean;
    submittedAt?: string | null;
  };
};

const initialState: AssignmentActionState = {
  success: false,
};

function SubmitButton({ mode }: { mode: FormMode }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      <Save className="mr-2 size-4" />
      {pending
        ? mode === "create"
          ? "Creating..."
          : "Saving..."
        : mode === "create"
          ? "Create assignment"
          : "Save changes"}
    </Button>
  );
}

export function AssignmentForm({
  mode,
  action,
  initialValues,
}: AssignmentFormProps) {
  const [state, formAction] = useActionState(action, initialState);

  const dueDefault = useMemo(() => {
    if (!initialValues?.dueAt) return "";
    const d = new Date(initialValues.dueAt);
    const pad = (n: number) => String(n).padStart(2, "0");

    const year = d.getFullYear();
    const month = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    const hours = pad(d.getHours());
    const minutes = pad(d.getMinutes());

    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }, [initialValues?.dueAt]);

  const submittedLocked = initialValues?.submittedAt != null;

  return (
    <form action={formAction} className="space-y-6">
      {state.message ? (
        <div className="flex items-start gap-3 rounded-2xl border bg-card p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">Please review the form</p>
            <p className="text-muted-foreground">{state.message}</p>
          </div>
        </div>
      ) : null}

      {submittedLocked ? (
        <div className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
          This assignment has already been submitted through proof upload. You can
          still edit metadata like title, course, and due date, but completion
          remains upload-driven.
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <label htmlFor="title" className="text-sm font-medium">
            Title
          </label>
          <input
            id="title"
            name="title"
            defaultValue={initialValues?.title ?? ""}
            className="w-full rounded-2xl border bg-background px-4 py-3 text-sm outline-none ring-0 placeholder:text-muted-foreground"
            placeholder="e.g. Linear Algebra Problem Set 6"
          />
          {state.fieldErrors?.title ? (
            <p className="text-sm text-muted-foreground">{state.fieldErrors.title[0]}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="course" className="text-sm font-medium">
            Course
          </label>
          <input
            id="course"
            name="course"
            defaultValue={initialValues?.course ?? ""}
            className="w-full rounded-2xl border bg-background px-4 py-3 text-sm outline-none"
            placeholder="e.g. COSC 3380"
          />
          {state.fieldErrors?.course ? (
            <p className="text-sm text-muted-foreground">{state.fieldErrors.course[0]}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="dueAt" className="text-sm font-medium">
            Due date
          </label>
          <input
            id="dueAt"
            name="dueAt"
            type="datetime-local"
            defaultValue={dueDefault}
            className="w-full rounded-2xl border bg-background px-4 py-3 text-sm outline-none"
          />
          {state.fieldErrors?.dueAt ? (
            <p className="text-sm text-muted-foreground">{state.fieldErrors.dueAt[0]}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="priority" className="text-sm font-medium">
            Priority
          </label>
          <select
            id="priority"
            name="priority"
            defaultValue={initialValues?.priority ?? "medium"}
            className="w-full rounded-2xl border bg-background px-4 py-3 text-sm outline-none"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          {state.fieldErrors?.priority ? (
            <p className="text-sm text-muted-foreground">
              {state.fieldErrors.priority[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="status" className="text-sm font-medium">
            Workflow status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={
              initialValues?.status === "submitted"
                ? "pending"
                : (initialValues?.status ?? "pending")
            }
            disabled={submittedLocked}
            className="w-full rounded-2xl border bg-background px-4 py-3 text-sm outline-none disabled:opacity-60"
          >
            <option value="pending">Pending</option>
            <option value="needs_proof">Needs Proof</option>
            <option value="overdue">Overdue</option>
          </select>
          <p className="text-xs text-muted-foreground">
            “Submitted” is not editable here. It is set automatically after proof
            upload.
          </p>
          {state.fieldErrors?.status ? (
            <p className="text-sm text-muted-foreground">{state.fieldErrors.status[0]}</p>
          ) : null}
        </div>

        <div className="space-y-2 md:col-span-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            defaultValue={initialValues?.description ?? ""}
            rows={5}
            className="w-full rounded-2xl border bg-background px-4 py-3 text-sm outline-none"
            placeholder="Optional notes, instructions, or submission details"
          />
          {state.fieldErrors?.description ? (
            <p className="text-sm text-muted-foreground">
              {state.fieldErrors.description[0]}
            </p>
          ) : null}
        </div>
      </div>

      <div className="rounded-2xl border bg-card p-4">
        <div className="flex items-start gap-3">
          <input
            id="proofRequired"
            name="proofRequired"
            type="hidden"
            value={initialValues?.proofRequired === false ? "false" : "true"}
          />
          <div>
            <p className="text-sm font-medium">Proof required</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Mission Zero assumes assignments are cleared by upload proof. This
              stays enabled for normal usage.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end">
        <SubmitButton mode={mode} />
      </div>
    </form>
  );
}
