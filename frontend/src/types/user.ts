export type UserRole =
  "Administrator" | "Risk Analyst" | "Compliance Officer" | "Viewer";
export interface WorkspaceUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  active: boolean;
}
