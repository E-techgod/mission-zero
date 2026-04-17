import { notFound } from "next/navigation";
import { AssignmentDetailCard } from "@/components/assignments/assignment-detail-card";
import { PageShell } from "@/components/app-shell/page-shell";
import { ProofUploadDropzone } from "@/components/uploads/proof-upload-dropzone";
import { ProofUploadList } from "@/components/uploads/proof-upload-list";
import { createClient } from "@/lib/supabase/server";

export default async function AssignmentDetailPage({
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

  const [{ data: assignment, error: assignmentError }, { data: uploads }] =
    await Promise.all([
      supabase
        .from("assignments")
        .select(
          "id, title, course, description, due_at, priority, status, proof_required, submitted_at, created_at",
        )
        .eq("id", id)
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("uploads")
        .select("id, file_name, file_size, mime_type, uploaded_at, status")
        .eq("assignment_id", id)
        .eq("user_id", user.id)
        .order("uploaded_at", { ascending: false }),
    ]);

  if (assignmentError || !assignment) {
    notFound();
  }

  return (
    <PageShell
      title="Assignment detail"
      description="Review metadata, upload proof, and let status update automatically."
    >
      <div className="space-y-6">
        <AssignmentDetailCard assignment={assignment} />

        <section className="rounded-[2rem] border bg-card p-6 shadow-sm md:p-8">
          <h2 className="text-xl font-semibold tracking-tight">Proof upload</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Uploading proof here is what clears the assignment in Mission Zero.
          </p>

          <div className="mt-6">
            <ProofUploadDropzone
              assignmentId={assignment.id}
              userId={user.id}
            />
          </div>
        </section>

        <section className="rounded-[2rem] border bg-card p-6 shadow-sm md:p-8">
          <h2 className="text-xl font-semibold tracking-tight">
            Uploaded proof
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Removing uploaded proof may revert the assignment status depending on
            your database trigger logic.
          </p>

          <div className="mt-6">
            <ProofUploadList
              assignmentId={assignment.id}
              items={(uploads ?? []) as Array<{
                id: string;
                file_name: string;
                file_size: number;
                mime_type: string;
                uploaded_at: string | null;
                status: "uploading" | "uploaded" | "failed";
              }>}
            />
          </div>
        </section>
      </div>
    </PageShell>
  );
}