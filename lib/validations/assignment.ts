import { z } from "zod";

export const assignmentPrioritySchema = z.enum(["low", "medium", "high"]);

export const assignmentEditableStatusSchema = z.enum([
  "pending",
  "needs_proof",
  "overdue",
]);

/**
 * Important:
 * We intentionally exclude "submitted" from editable form input.
 * Completion must come from proof upload, not manual status changes.
 */
export const assignmentFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(120, "Title must be 120 characters or fewer"),
  course: z
    .string()
    .trim()
    .min(1, "Course is required")
    .max(80, "Course must be 80 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2000 characters or fewer")
    .optional()
    .or(z.literal("")),
  dueAt: z
    .string()
    .min(1, "Due date is required")
    .refine((value) => !Number.isNaN(new Date(value).getTime()), {
      message: "Enter a valid due date",
    }),
  priority: assignmentPrioritySchema,
  /**
   * This is optional in the form. If omitted, backend derives it.
   * If included, it still cannot be "submitted".
   */
  status: assignmentEditableStatusSchema.optional(),
  proofRequired: z.boolean().default(true),
});

export type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;