import { api } from "./api";

export type MemberRole = "owner" | "admin" | "manager" | "employee";
export type MemberStatus = "active" | "suspended";

export interface OrganizationMember {
  _id: string;
  role: MemberRole;
  status: MemberStatus;
  createdAt?: string;
  user?: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
}

const getOrganizationId = () => {
  const organizationId = localStorage.getItem("ercp_organization_id");

  if (!organizationId) {
    throw new Error("Organization not selected. Please log in again.");
  }

  return organizationId;
};

export const userService = {
  async list(): Promise<OrganizationMember[]> {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/users/organizations/${organizationId}/members`,
    );
    return data.members ?? [];
  },

  async getById(memberId: string): Promise<OrganizationMember> {
    const organizationId = getOrganizationId();
    const { data } = await api.get(
      `/users/organizations/${organizationId}/members/${memberId}`,
    );
    return data.member;
  },

  async add(userId: string, role: Exclude<MemberRole, "owner"> = "employee") {
    const organizationId = getOrganizationId();
    const { data } = await api.post("/users/members", {
      userId,
      organizationId,
      role,
    });
    return data.member as OrganizationMember;
  },

  async update(
    memberId: string,
    changes: Partial<Pick<OrganizationMember, "role" | "status">>,
  ) {
    const organizationId = getOrganizationId();
    const { data } = await api.put(
      `/users/organizations/${organizationId}/members/${memberId}`,
      changes,
    );
    return data.member as OrganizationMember;
  },

  async remove(memberId: string) {
    const organizationId = getOrganizationId();
    const { data } = await api.delete(
      `/users/organizations/${organizationId}/members/${memberId}`,
    );
    return data;
  },
};
