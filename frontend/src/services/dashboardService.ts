
import { api } from "./api";

const getOrganizationId = () => {
  const organizationId = localStorage.getItem("ercp_organization_id");

  if (!organizationId) {
    throw new Error("Please select an organization first.");
  }

  return organizationId;
};

export const dashboardService = {
  async summary() {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/${organizationId}/dashboard/summary`
    );
    return data;
  },

  async riskAnalytics() {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/${organizationId}/dashboard/risk-analytics`
    );
    return data;
  },

  async complianceAnalytics() {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/${organizationId}/dashboard/compliance-analytics`
    );
    return data;
  },

  async auditAnalytics() {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/${organizationId}/dashboard/audit-analytics`
    );
    return data;
  },

  async findingAnalytics() {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/${organizationId}/dashboard/finding-analytics`
    );
    return data;
  },
  

  async monthlyRiskTrends() {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/${organizationId}/dashboard/monthly-risk-trends`
    );
    return data;
  },
  
};

