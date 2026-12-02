
import { api } from "./api";

export type IncidentSeverity = "low" | "medium" | "high" | "critical";
export type IncidentPriority = "low" | "medium" | "high" | "urgent";
export type IncidentStatus =
  | "open"
  | "investigating"
  | "resolved"
  | "closed";

export interface IncidentUser {
  _id: string;
  name?: string;
  email?: string;
}

export interface ApiIncident {
  _id: string;
  title: string;
  description: string;
  category: string;
  severity: IncidentSeverity;
  priority: IncidentPriority;
  status: IncidentStatus;
  assignedTo?: IncidentUser | null;
  createdBy?: IncidentUser;
  organization: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  closedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

const getOrganizationId = () => {
  const organizationId = localStorage.getItem("ercp_organization_id");

  if (!organizationId) {
    throw new Error("Please select an organization first.");
  }

  return organizationId;
};

export const incidentService = {
  async list(params: {
    limit?: number;
    page?: number;
    search?: string;
    status?: IncidentStatus | string;
    severity?: IncidentSeverity | string;
    priority?: IncidentPriority | string;
  } = {}) {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/${organizationId}/incidents`,
      { params },
    );

    return data;
  },

  async getById(id: string): Promise<ApiIncident> {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/${organizationId}/incidents/${id}`,
    );

    return data.incident as ApiIncident;
  },

  async create(payload: {
    title: string;
    description: string;
    category: string;
    severity: IncidentSeverity;
    priority: IncidentPriority;
  }): Promise<ApiIncident> {
    const organizationId = getOrganizationId();

    const { data } = await api.post(
      `/${organizationId}/incidents`,
      payload,
    );

    return data.incident as ApiIncident;
  },

  async update(
    id: string,
    payload: Partial<Pick<
      ApiIncident,
      "title" | "description" | "category" | "severity" | "priority"
    >>,
  ): Promise<ApiIncident> {
    const organizationId = getOrganizationId();

    const { data } = await api.put(
      `/${organizationId}/incidents/${id}`,
      payload,
    );

    return data.incident as ApiIncident;
  },

  async assign(
    id: string,
    assignedTo: string,
  ): Promise<ApiIncident> {
    const organizationId = getOrganizationId();

    const { data } = await api.patch(
      `/${organizationId}/incidents/${id}/assign`,
      { assignedTo },
    );

    return data.incident as ApiIncident;
  },

  async updateStatus(
    id: string,
    status: IncidentStatus,
    resolutionNotes?: string,
  ): Promise<ApiIncident> {
    const organizationId = getOrganizationId();

    const { data } = await api.patch(
      `/${organizationId}/incidents/${id}/status`,
      {
        status,
        ...(resolutionNotes ? { resolutionNotes } : {}),
      },
    );

    return data.incident as ApiIncident;
  },

  async remove(id: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.delete(
      `/${organizationId}/incidents/${id}`,
    );

    return data;
  },
};
