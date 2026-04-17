"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SaveUploadMetadataState = {
  success: boolean;
  message?: string;
};

type SaveUploadMetadataInput = {
  assignmentId: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  bucketName?: string;
};

export async function saveUploadMetadataAction(
  input: SaveUploadMetadataInput,
): Promise<SaveUploadMetadataState> {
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

  const { data: assignment, error: assignmentError } = await supabase
    .from("assignments")
    .select("id, user_id")
    .eq("id", input.assignmentId)
    .eq("user_id", user.id)
    .single();

  if (assignmentError || !assignment) {
    return {
      success: false,
      message: "Assignment not found.",
    };
  }

  const expectedPrefix = `${user.id}/${input.assignmentId}/`;

  if (!input.filePath.startsWith(expectedPrefix)) {
    return {
      success: false,
      message: "Upload path does not match the assignment owner.",
    };
  }

  const { error } = await supabase.from("uploads").insert({
    assignment_id: input.assignmentId,
    user_id: user.id,
    file_name: input.fileName,
    file_path: input.filePath,
    file_size: input.fileSize,
    mime_type: input.mimeType,
    bucket_name: input.bucketName ?? "assignment-proofs",
    status: "uploaded",
    metadata: {},
  });

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  revalidatePath(`/assignments/${input.assignmentId}`);
  revalidatePath("/assignments");
  revalidatePath("/dashboard");

  return {
    success: true,
  };
}

export async function deleteUploadAction(uploadId: string, assignmentId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("You must be signed in.");
  }

  const { data: upload, error: uploadError } = await supabase
    .from("uploads")
    .select("id, user_id, file_path, bucket_name")
    .eq("id", uploadId)
    .eq("user_id", user.id)
    .single();

  if (uploadError || !upload) {
    throw new Error("Upload not found.");
  }

  const { error: storageError } = await supabase.storage
    .from(upload.bucket_name)
    .remove([upload.file_path]);

  if (storageError) {
    throw new Error(storageError.message);
  }

  const { error: dbError } = await supabase
    .from("uploads")
    .delete()
    .eq("id", uploadId)
    .eq("user_id", user.id);

  if (dbError) {
    throw new Error(dbError.message);
  }

  revalidatePath(`/assignments/${assignmentId}`);
  revalidatePath("/assignments");
  revalidatePath("/dashboard");
}
