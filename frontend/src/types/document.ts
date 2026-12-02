export interface DocumentRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  status: "Uploaded" | "Processing" | "Analyzed" | "Failed";
  findingsCount: number;
}
