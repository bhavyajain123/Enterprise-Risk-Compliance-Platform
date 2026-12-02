
import { api } from "./api";
import type { ApiDocument } from "./documentService";


export type AuditStatus =
  | "planned"
  | "in-progress"
  | "completed"
  | "cancelled";

export type AuditFramework =
  | "ISO 27001"
  | "GDPR"
  | "DPDP"
  | "SOC 2";

export type FindingSeverity =
  | "low"
  | "medium"
  | "high"
  | "critical";

export type FindingStatus =
  | "open"
  | "in-progress"
  | "resolved"
  | "closed";

export interface ApiAudit {
  _id: string;
  title: string;
  framework: AuditFramework;
  scope: string;
  auditor: string;
  startDate: string;
  endDate: string;
  findings: string;
  status: AuditStatus;
  organization: string;
  createdAt: string;
  updatedAt: string;
  evidenceDocuments?: ApiDocument[];
  createdBy?: {
    name?: string;
    email?: string;
  };
}

export interface ApiAuditFinding {
  _id: string;
  audit: string | {
    _id: string;
    title: string;
    framework: AuditFramework;
  };
  title: string;
  description: string;
  severity: FindingSeverity;
  evidence: string;
  correctiveAction: string;
  assignedTo: string;
  dueDate: string;
  status: FindingStatus;
  createdAt: string;
  updatedAt: string;
  evidenceDocuments?: ApiDocument[];
  createdBy?: {
    name?: string;
    email?: string;
  };
}

export interface AuditPayload {
  title: string;
  framework: AuditFramework;
  scope: string;
  auditor: string;
  startDate: string;
  endDate: string;
  findings?: string;
}

export interface FindingPayload {
  audit: string;
  title: string;
  description: string;
  severity: FindingSeverity;
  evidence?: string;
  correctiveAction: string;
  assignedTo: string;
  dueDate: string;
}

export interface AuditFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  framework?: string;
}

export interface FindingFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  severity?: string;
  audit?: string;
}

const getOrganizationId = () => {
  const id = localStorage.getItem("ercp_organization_id");

  if (!id) {
    throw new Error("Please select an organization first.");
  }

  return id;
};

export const auditService = {
  async listAudits(params: AuditFilters = {}) {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/${organizationId}/audits`,
      { params }
    );

    return {
      audits: data.audits as ApiAudit[],
      pagination: data.pagination,
    };
  },

  async getAudit(id: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/${organizationId}/audits/${id}`
    );

    return data.audit as ApiAudit;
  },

  async createAudit(payload: AuditPayload) {
    const organizationId = getOrganizationId();

    const { data } = await api.post(
      `/${organizationId}/audits`,
      payload
    );

    return data.audit as ApiAudit;
  },

  async updateAudit(
    id: string,
    payload: Partial<AuditPayload> & {
      status?: AuditStatus;
    }
  ) {
    const organizationId = getOrganizationId();

    const { data } = await api.put(
      `/${organizationId}/audits/${id}`,
      payload
    );

    return data.audit as ApiAudit;
  },

  async deleteAudit(id: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.delete(
      `/${organizationId}/audits/${id}`
    );

    return data;
  },
    async attachEvidence(findingId: string, documentId: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.post(
      `/${organizationId}/audit-findings/${findingId}/evidence/${documentId}`
    );

    return data.finding as ApiAuditFinding;
  },

  async detachEvidence(findingId: string, documentId: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.delete(
      `/${organizationId}/audit-findings/${findingId}/evidence/${documentId}`
    );

    return data.finding as ApiAuditFinding;
  },

  async listFindings(params: FindingFilters = {}) {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/${organizationId}/audit-findings`,
      { params }
    );

    return {
      findings: data.findings as ApiAuditFinding[],
      pagination: data.pagination,
    };
  },

  async getFinding(id: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.get(
      `/${organizationId}/audit-findings/${id}`
    );

    return data.finding as ApiAuditFinding;
  },
  async getFindingEvidenceHistory(findingId: string) {
  const organizationId = getOrganizationId();

  const { data } = await api.get(
    `/${organizationId}/audit-findings/${findingId}/history`
  );

  return data as {
    success: boolean;
    count: number;
    history: Array<{
      _id: string;
      action: string;
      module: string;
      description: string;
      sequence: number;
      previousHash: string;
      currentHash: string;
      createdAt: string;
      user?: {
        name?: string;
        email?: string;
        role?: string;
      };
      changes?: {
        after?: {
          eventType?: string;
          documentName?: string;
        };
      };
    }>;
  };
},

  async createFinding(payload: FindingPayload) {
    const organizationId = getOrganizationId();

    const { data } = await api.post(
      `/${organizationId}/audit-findings`,
      payload
    );

    return data.finding as ApiAuditFinding;
  },

  async updateFinding(
    id: string,
    payload: Partial<FindingPayload> & {
      status?: FindingStatus;
    }
  ) {
    const organizationId = getOrganizationId();

    const { data } = await api.put(
      `/${organizationId}/audit-findings/${id}`,
      payload
    );

    return data.finding as ApiAuditFinding;
  },

  async deleteFinding(id: string) {
    const organizationId = getOrganizationId();

    const { data } = await api.delete(
      `/${organizationId}/audit-findings/${id}`
    );

    return data;
  },
};
