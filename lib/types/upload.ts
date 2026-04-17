export type UploadStatus = "uploading" | "uploaded" | "failed";

export interface Upload {
  id: string;
  assignment_id: string;
  file_name: string;
  storage_path?: string | null;
  uploaded_at: string | null;
  status: UploadStatus;
}
