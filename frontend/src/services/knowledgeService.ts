import { api } from "./api";

export interface KnowledgeDocument {
  _id: string;
  originalName: string;
  category: "policy" | "compliance" | "audit" | "risk" | "contract" | "other";
  description?: string;
  size: number;
  status: "uploaded" | "processing" | "processed" | "failed";
  mimeType: string;
  createdAt: string;
  uploadedBy?: {
    name?: string;
    email?: string;
  };
}

const getOrganizationId = () => {
  const organizationId = localStorage.getItem("ercp_organization_id");

  if (!organizationId) {
    throw new Error("Please select an organization first.");
  }

  return organizationId;
};

export const knowledgeService = {
  async list(): Promise<KnowledgeDocument[]> {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/documents/organizations/${organizationId}`,
    );
    return data.documents as KnowledgeDocument[];
  },

  async upload(file: File, category: KnowledgeDocument["category"] = "other") {
    const organizationId = getOrganizationId();
    const form = new FormData();
    form.append("file", file);
    form.append("category", category);

    const { data } = await api.post(
      `/documents/organizations/${organizationId}/upload`,
      form,
    );

    return data.document;
  },

  async download(documentId: string): Promise<Blob> {
    const { data } = await api.get(`/documents/${documentId}/download`, {
      responseType: "blob",
    });
    return data as Blob;
  },

  async remove(documentId: string) {
    const { data } = await api.delete(`/documents/${documentId}`);
    return data;
  },
    async query(question: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.post(
      `/documents/organizations/${organizationId}/rag/query`,
      { question }
    );

    return data as {
      answer: string;
      mode: string;
      sources: {
        id: string;
        title: string;
        documentId: string;
        excerpt: string;
        score: number;
      }[];
    };
  },
};
