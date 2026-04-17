import { notFound } from "next/navigation";
import { AssignmentForm } from "@/components/assignments/assignment-form";
import { PageShell } from "@/components/app-shell/page-shell";
import { updateAssignmentAction } from "@/app/(app)/assignments/actions";
import { createClient } from "@/lib/supabase/server";

export default async function EditAssignmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: assignment, error } = await supabase
    .from("assignments")
    .select(
      "id, title, course, description, due_at, priority, status, proof_required, submitted_at",
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !assignment) {
    notFound();
  }

  const boundAction = updateAssignmentAction.bind(null, id);

  return (
    <PageShell
      title="Edit assignment"
      description="Update assignment details without breaking upload-driven completion."
    >
      <div className="rounded-[2rem] border bg-card p-6 shadow-sm md:p-8">
        <AssignmentForm
          mode="edit"
          action={boundAction}
          initialValues={{
            title: assignment.title,
            course: assignment.course,
            description: assignment.description,
            dueAt: assignment.due_at,
            priority: assignment.priority,
            status: assignment.status,
            proofRequired: assignment.proof_required,
            submittedAt: assignment.submitted_at,
          }}
        />
      </div>
    </PageShell>
  );
}