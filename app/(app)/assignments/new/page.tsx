import { AssignmentForm } from "@/components/assignments/assignment-form";
import { PageShell } from "@/components/app-shell/page-shell";
import { createAssignmentAction } from "@/app/(app)/assignments/actions";

export default function NewAssignmentPage() {
  return (
    <PageShell
      title="New assignment"
      description="Add a new assignment to Mission Zero."
    >
      <div className="rounded-[2rem] border bg-card p-6 shadow-sm md:p-8">
        <AssignmentForm
          mode="create"
          action={createAssignmentAction}
          initialValues={{
            priority: "medium",
            status: "pending",
            proofRequired: true,
          }}
        />
      </div>
    </PageShell>
  );
}