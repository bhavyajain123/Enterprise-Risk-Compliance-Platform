import type { UserRole } from "../types/user";
export const rolePermissions: Record<UserRole, string[]> = {
  Administrator: ["*"],
  "Risk Analyst": ["risks:read", "risks:write", "vendors:read"],
  "Compliance Officer": [
    "compliance:read",
    "compliance:write",
    "documents:read",
  ],
  Viewer: ["dashboard:read", "reports:read"],
};
export const can = (role: UserRole, permission: string) =>
  rolePermissions[role].includes("*") ||
  rolePermissions[role].includes(permission);
