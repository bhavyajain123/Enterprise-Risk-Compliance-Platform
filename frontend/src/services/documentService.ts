
import { api } from "./api";

export interface ApiDocument {
  _id: string;
  originalName: string;
  category: string;
  size: number;
  mimeType: string;
  description?: string;
  status: string;
  createdAt: string;
  uploadedBy?: {
    name?: string;
    email?: string;
  };
}

const getOrganizationId = () => {
  const id = localStorage.getItem("ercp_organization_id");

  if (!id) {
    throw new Error("Please select an organization first.");
  }

  return id;
};

export const documentService = {
  async list(): Promise<ApiDocument[]> {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/documents/organizations/${organizationId}`
    );

    return data.documents as ApiDocument[];
  },

  async getById(documentId: string): Promise<ApiDocument> {
    const { data } = await api.get(`/documents/${documentId}`);
    return data.document as ApiDocument;
  },

  async upload(
    file: File,
    category = "other",
    description = ""
  ) {
    const organizationId = getOrganizationId();

    const form = new FormData();
    form.append("file", file);
    form.append("category", category);
    form.append("description", description);

    const { data } = await api.post(
      `/documents/organizations/${organizationId}/upload`,
      form
    );

    return data;
  },

  async update(
    documentId: string,
    changes: {
      category?: string;
      description?: string;
    }
  ) {
    const { data } = await api.put(
      `/documents/${documentId}`,
      changes
    );

    return data.document as ApiDocument;
  },

  async download(documentId: string): Promise<Blob> {
    const { data } = await api.get(
      `/documents/${documentId}/download`,
      { responseType: "blob" }
    );

    return data as Blob;
  },

  async delete(documentId: string) {
    const { data } = await api.delete(
      `/documents/${documentId}`
    );

    return data;
  },
};
