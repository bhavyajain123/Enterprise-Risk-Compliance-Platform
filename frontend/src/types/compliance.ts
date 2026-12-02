export interface ComplianceControl {
  id: string;
  framework: string;
  code: string;
  title: string;
  owner: string;
  status: "Passed" | "Failed" | "Needs review";
}
export interface ComplianceGap {
  id: string;
  controlId: string;
  description: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  owner: string;
}
