
import {api} from "./api";

const getOrganizationId = () => {
  const id = localStorage.getItem("ercp_organization_id");

  if (!id) {
    throw new Error("Please select an organization first.");
  }

  return id;
};

export const complianceService = {
  async frameworks() {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/compliance/frameworks/organizations/${organizationId}`
    );

    return data.frameworks;
  },

  async controls(frameworkId: string) {
    const { data } = await api.get(
      `/compliance/controls/frameworks/${frameworkId}`
    );

    return data.controls;
  },

async createControl(payload: {
  frameworkId: string;
  controlId: string;
  title: string;
  category: string;
  description: string;
  mandatory?: boolean;
  guidance?: string;
}) {
  const { data } = await api.post(
    "/compliance/controls",
    payload
  );

  return data.control;
},
  async updateControl(id: string, payload: Record<string, unknown>) {
    const { data } = await api.put(`/compliance/controls/${id}`, payload);
    return data.control;
  },

  async deleteControl(id: string) {
    const { data } = await api.delete(`/compliance/controls/${id}`);
    return data;
  },

  async createAssessment(payload: Record<string, unknown>) {
    const { data } = await api.post("/compliance/assessments", payload);
    return data.assessment;
  },

  async assessmentHistory(controlId: string) {
    const { data } = await api.get(
      `/compliance/assessments/controls/${controlId}/history`
    );

    return data.assessments;
  },

  async assessment(id: string) {
    
    const { data } = await api.get(`/compliance/assessments/${id}`);
    return data.assessment;
  },

  async uploadEvidence(file: File, description = "") {
    const organizationId = getOrganizationId();

    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", "compliance");
    formData.append("description", description);

    const { data } = await api.post(
      `/documents/organizations/${organizationId}/upload`,
      formData
    );

    return data.document;
  },

  async attachEvidence(assessmentId: string, documentId: string) {
    const { data } = await api.post(
      `/compliance/assessments/${assessmentId}/evidence`,
      { documentId }
    );

    return data.assessment;
  },

  async removeEvidence(assessmentId: string, documentId: string) {
    const { data } = await api.delete(
      `/compliance/assessments/${assessmentId}/evidence/${documentId}`
    );

    return data.assessment;
  },

  async downloadEvidence(documentId: string) {
    const { data } = await api.get(
      `/documents/${documentId}/download`,
      { responseType: "blob" }
    );

    return data as Blob;
  },

  async createFramework(payload: {
  organizationId: string;
  name: string;
  code: string;
  version?: string;
  description: string;
  status?: "active" | "inactive" | "archived";
}) {
  const { data } = await api.post(
    "/compliance/frameworks",
    payload
  );

  return data.framework;
},
};
