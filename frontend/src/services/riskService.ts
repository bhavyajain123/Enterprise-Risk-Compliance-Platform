import { api } from "./api";

export interface ApiRisk {
  _id: string;
  title: string;
  description: string;
  category: string;
  likelihood: number;
  impact: number;
  riskScore: number;
  severity: "low" | "medium" | "high" | "critical";
  status: "open" | "in-progress" | "mitigated" | "closed";
  createdAt: string;
  createdBy?: {
    name?: string;
    email?: string;
  };
}
export interface RiskPredictionInput {
  likelihood: number;
  impact: number;
  control_effectiveness?: number;
  exposure_days?: number;
  financial_exposure?: number;
  incident_count?: number;
}

export interface RiskPrediction {
  score: number;
  level: string;
  factors?: unknown[];
}

const getOrganizationId = () => {
  const id = localStorage.getItem("ercp_organization_id");

  if (!id) {
    throw new Error("Please select an organization first.");
  }

  return id;
};

export const riskService = {
  async list(params: {
    limit?: number;
    page?: number;
    search?: string;
    status?: string;
    severity?: string;
  } = {}) {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/${organizationId}/risks`,
      { params }
    );

    return data;
  },

  async create(payload: {
    title: string;
    description: string;
    category: string;
    likelihood: number;
    impact: number;
  }) {
    const organizationId = getOrganizationId();

    const { data } = await api.post(
      `/${organizationId}/risks`,
      payload
    );

    return data.risk as ApiRisk;
  },

  async update(
    id: string,
    payload: Partial<ApiRisk>
  ) {
    const organizationId = getOrganizationId();

    const { data } = await api.put(
      `/${organizationId}/risks/${id}`,
      payload
    );

    return data.risk as ApiRisk;
  },

  async remove(id: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.delete(
      `/${organizationId}/risks/${id}`
    );

    return data;
  },
    async predict(payload: RiskPredictionInput) {
    const organizationId = getOrganizationId();

    const { data } = await api.post(
      `/${organizationId}/ai/ml-risk-prediction`,
      payload
    );

    return data.prediction as RiskPrediction;
  },

  async assess() {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/${organizationId}/risks/assessment/summary`
    );

    return data;
  },
};