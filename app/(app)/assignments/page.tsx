import Link from "next/link";
import { Plus } from "lucide-react";
import { AssignmentList } from "@/components/assignments/assignment-list";
import { PageShell } from "@/components/app-shell/page-shell";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

type AssignmentRow = {
  id: string;
  title: string;
  course: string;
  due_at: string;
  status: "pending" | "needs_proof" | "submitted" | "overdue";
  priority: "low" | "medium" | "high";
};

type UploadRow = {
  assignment_id: string;
};

export default async function AssignmentsPage() {
  const supabase = await createClient();

  const [
    { data: assignments, error: assignmentsError },
    { data: uploads, error: uploadsError },
  ] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, course, due_at, status, priority")
      .order("due_at", { ascending: true }),
    supabase
      .from("uploads")
      .select("assignment_id")
      .eq("status", "uploaded"),
  ]);

  if (assignmentsError) {
    throw new Error(assignmentsError.message);
  }

  if (uploadsError) {
    throw new Error(uploadsError.message);
  }

  const uploadedAssignmentIds = new Set(
    ((uploads ?? []) as UploadRow[]).map((upload) => upload.assignment_id),
  );

  const items = ((assignments ?? []) as AssignmentRow[]).map((assignment) => ({
    id: assignment.id,
    title: assignment.title,
    course: assignment.course,
    dueAt: assignment.due_at,
    status: assignment.status,
    priority: assignment.priority,
    hasUpload: uploadedAssignmentIds.has(assignment.id),
  }));

  return (
    <PageShell
      title="Assignments"
      description="Track coursework and upload proof to clear items from your queue."
      action={
        <Button asChild>
          <Link href="/assignments/new">
            <Plus className="mr-2 size-4" />
            New assignment
          </Link>
        </Button>
      }
    >
      <AssignmentList items={items} />
    </PageShell>
  );
}
