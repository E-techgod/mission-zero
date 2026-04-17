"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  assignmentFormSchema,
  type AssignmentFormValues,
} from "@/lib/validations/assignment";

export type AssignmentActionState = {
  success: boolean;
  message?: string;
  fieldErrors?: Partial<Record<keyof AssignmentFormValues, string[]>>;
};

function deriveEditableStatus(dueAt: string) {
  const dueDate = new Date(dueAt);
  const now = new Date();

  if (dueDate.getTime() < now.getTime()) {
    return "overdue" as const;
  }

  return "pending" as const;
}

export async function createAssignmentAction(
  _prevState: AssignmentActionState,
  formData: FormData,
): Promise<AssignmentActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      message: "You must be signed in.",
    };
  }

  const raw = {
    title: formData.get("title"),
    course: formData.get("course"),
    description: formData.get("description"),
    dueAt: formData.get("dueAt"),
    priority: formData.get("priority"),
    status: formData.get("status") || undefined,
    proofRequired: formData.get("proofRequired") === "true",
  };

  const parsed = assignmentFormSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const values = parsed.data;

  const status = values.status ?? deriveEditableStatus(values.dueAt);

  const { error } = await supabase.from("assignments").insert({
    user_id: user.id,
    title: values.title,
    course: values.course,
    description: values.description || null,
    due_at: new Date(values.dueAt).toISOString(),
    priority: values.priority,
    status,
    proof_required: values.proofRequired,
  });

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  revalidatePath("/assignments");
  revalidatePath("/dashboard");
  redirect("/assignments");
}

export async function updateAssignmentAction(
  assignmentId: string,
  _prevState: AssignmentActionState,
  formData: FormData,
): Promise<AssignmentActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      message: "You must be signed in.",
    };
  }

  const raw = {
    title: formData.get("title"),
    course: formData.get("course"),
    description: formData.get("description"),
    dueAt: formData.get("dueAt"),
    priority: formData.get("priority"),
    status: formData.get("status") || undefined,
    proofRequired: formData.get("proofRequired") === "true",
  };

  const parsed = assignmentFormSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const values = parsed.data;

  const { data: existing, error: fetchError } = await supabase
    .from("assignments")
    .select("id, user_id, submitted_at")
    .eq("id", assignmentId)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return {
      success: false,
      message: "Assignment not found.",
    };
  }

  /**
   * If already submitted, do not let normal edit flow unset or fake it.
   * Keep submitted status untouched; uploads own completion state.
   */
  const derivedStatus =
    existing.submitted_at !== null
      ? undefined
      : values.status ?? deriveEditableStatus(values.dueAt);

  const updatePayload: Record<string, unknown> = {
    title: values.title,
    course: values.course,
    description: values.description || null,
    due_at: new Date(values.dueAt).toISOString(),
    priority: values.priority,
    proof_required: values.proofRequired,
  };

  if (derivedStatus) {
    updatePayload.status = derivedStatus;
  }

  const { error } = await supabase
    .from("assignments")
    .update(updatePayload)
    .eq("id", assignmentId)
    .eq("user_id", user.id);

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  revalidatePath("/assignments");
  revalidatePath(`/assignments/${assignmentId}`);
  revalidatePath("/dashboard");
  redirect(`/assignments/${assignmentId}`);
}

export async function deleteAssignmentAction(assignmentId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("assignments")
    .delete()
    .eq("id", assignmentId)
    .eq("user_id", user.id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/assignments");
  revalidatePath("/dashboard");
  redirect("/assignments");
}