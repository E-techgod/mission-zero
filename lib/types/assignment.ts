export type AssignmentPriority = "low" | "medium" | "high";

export type AssignmentStatus =
  | "pending"
  | "needs_proof"
  | "submitted"
  | "overdue";

export interface Assignment {
  id: string;
  user_id: string;
  title: string;
  course: string;
  description: string | null;
  due_at: string;
  priority: AssignmentPriority;
  status: AssignmentStatus;
  proof_required: boolean;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}
