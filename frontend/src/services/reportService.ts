
import { api } from "./api";

const getOrganizationId = () => {
  const id = localStorage.getItem("ercp_organization_id");

  if (!id) {
    throw new Error("Please select an organization first.");
  }

  return id;
};

export interface ReportDateRange {
  from?: string;
  to?: string;
}

const getReportUrl = (endpoint: string) =>
  `/${getOrganizationId()}/reports/${endpoint}`;

export const reportService = {
  async overview() {
    const { data } = await api.get(getReportUrl("overview"));
    return data;
  },

  async risks() {
    const { data } = await api.get(getReportUrl("risks"));
    return data;
  },

  async compliance() {
    const { data } = await api.get(getReportUrl("compliance"));
    return data;
  },

  async audits() {
    const { data } = await api.get(getReportUrl("audits"));
    return data;
  },

  async findings() {
    const { data } = await api.get(getReportUrl("findings"));
    return data;
  },

  async monthlyRisks() {
    const { data } = await api.get(getReportUrl("monthly/risks"));
    return data;
  },

  async monthlyAudits() {
    const { data } = await api.get(getReportUrl("monthly/audits"));
    return data;
  },

  async monthlyFindings() {
    const { data } = await api.get(getReportUrl("monthly/findings"));
    return data;
  },

  async monthlyCompliance() {
    const { data } = await api.get(getReportUrl("monthly/compliance"));
    return data;
  },

  async assessmentCompliance() {
    const { data } = await api.get(
      getReportUrl("assessment-compliance")
    );
    return data;
  },

  async exportReport(
    type: "risks" | "compliance" | "audits" | "findings" | "assessments" | "pdf",
    range: ReportDateRange = {}
  ) {
    const { data } = await api.get(
      getReportUrl(`export/${type}`),
      {
        params: range,
        responseType: "blob"
      }
    );

    return data as Blob;
  }
};
