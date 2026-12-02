import { api } from "./api";

const getOrganizationId = () => {
  const organizationId = localStorage.getItem("ercp_organization_id");

  if (!organizationId) {
    throw new Error("Organization not selected. Please log in again.");
  }

  return organizationId;
};

export const aiService = {
async chat(message: string) {
  const organizationId = localStorage.getItem("ercp_organization_id");

  if (!organizationId) {
    throw new Error("Organization ID missing. Please login again.");
  }

  const { data } = await api.post(
    `/${organizationId}/ai/chat`,
    { message }
  );

  return data;
},

  async analyzeRisks() {
    const organizationId = getOrganizationId();
    const { data } = await api.post(
      `/${organizationId}/ai/risk-analysis`,
    );
    return data;
  },

  async analyzeCompliance() {
    const organizationId = getOrganizationId();
    const { data } = await api.post(
      `/${organizationId}/ai/compliance-insights`,
    );
    return data;
  },

  async analyzeAudits() {
    const organizationId = getOrganizationId();
    const { data } = await api.post(
      `/${organizationId}/ai/audit-insights`,
    );
    return data;
  },

  async recommendations() {
    const organizationId = getOrganizationId();
    const { data } = await api.post(
      `/${organizationId}/ai/recommendations`,
    );
    return data;
  },
async analyzeText(text: string) {
  const organizationId = getOrganizationId();

  const { data } = await api.post(
    `/${organizationId}/ai/nlp-analysis`,
    { text }
  );

  return data;
},
};
