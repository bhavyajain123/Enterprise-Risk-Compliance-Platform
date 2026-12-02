import { api } from "./api";

export type FraudStatus =
  | "reported"
  | "investigating"
  | "resolved"
  | "dismissed";

export type FraudSeverity = "low" | "medium" | "high" | "critical";

export type FraudCategory =
  | "financial"
  | "identity"
  | "data-theft"
  | "corruption"
  | "cyber"
  | "other";

export interface ApiFraud {
  _id: string;
  title: string;
  description: string;
  category: FraudCategory;
  severity: FraudSeverity;
  status: FraudStatus;
  evidence: string[];
  resolution?: string;
  createdAt: string;
  updatedAt: string;
  reportedBy?: { name?: string; email?: string };
  assignedTo?: { _id?: string; name?: string; email?: string } | null;
}

const getOrganizationId = () => {
  const organizationId = localStorage.getItem("ercp_organization_id");

  if (!organizationId) {
    throw new Error("Please select an organization first.");
  }

  return organizationId;
};

export const fraudService = {
  async list(params: {
    search?: string;
    status?: FraudStatus | "";
    severity?: FraudSeverity | "";
    category?: FraudCategory | "";
    page?: number;
    limit?: number;
  } = {}) {
    const organizationId = getOrganizationId();
    const { data } = await api.get(`/fraud/${organizationId}`, {
      params,
    });

    return {
      frauds: data.frauds as ApiFraud[],
      pagination: data.pagination,
    };
  },

  async get(fraudId: string) {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/fraud/${organizationId}/${fraudId}`,
    );
    return data.fraud as ApiFraud;
  },

  async create(payload: {
    title: string;
    description: string;
    category: FraudCategory;
    severity?: FraudSeverity;
    evidence?: string[];
  }) {
    const organizationId = getOrganizationId();
    const { data } = await api.post(
      `/fraud/${organizationId}`,
      payload,
    );
    return data.fraud as ApiFraud;
  },

  async update(
    fraudId: string,
    payload: Partial<{
      title: string;
      description: string;
      category: FraudCategory;
      severity: FraudSeverity;
      status: FraudStatus;
      assignedTo: string | null;
      evidence: string[];
      resolution: string;
    }>,
  ) {
    const organizationId = getOrganizationId();
    const { data } = await api.put(
      `/fraud/${organizationId}/${fraudId}`,
      payload,
    );
    return data.fraud as ApiFraud;
  },

  async remove(fraudId: string) {
    const organizationId = getOrganizationId();
    const { data } = await api.delete(
      `/fraud/${organizationId}/${fraudId}`,
    );
    return data;
  },
};
