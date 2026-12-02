
import { api } from "./api";

export interface Organization {
  _id: string;
  name: string;
  industry?: string;
  website?: string;
  slug?: string;
  status?: string;
  reportingCurrency?: string;

security?: {
  mfaRequired: boolean;
  sessionTimeoutMinutes: number;
};
}

export const organizationService = {
  async list(): Promise<Organization[]> {
    const { data } = await api.get("/organizations");
    return data.organizations || [];
  },

  async getById(id: string): Promise<Organization> {
    const { data } = await api.get(`/organizations/${id}`);
    return data.organization;
  },

async getSettings(id: string): Promise<Organization> {
  const { data } = await api.get(`/organizations/${id}/settings`);
  return data.organization;
},

async updateSettings(
  id: string,
  payload: {
    name?: string;
    industry?: string;
    website?: string;
    reportingCurrency?: string;
    security?: {
      mfaRequired: boolean;
      sessionTimeoutMinutes: number;
    };
  }
): Promise<Organization> {
  const { data } = await api.patch(
    `/organizations/${id}/settings`,
    payload
  );

  return data.organization;
}

};
