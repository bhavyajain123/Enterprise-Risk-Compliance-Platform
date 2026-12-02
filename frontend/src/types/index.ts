export type Severity = "Critical" | "High" | "Medium" | "Low";
export type RiskStatus = "Open" | "In progress" | "Under review" | "Mitigated";
export interface Risk {
  id: string;
  title: string;
  category: string;
  owner: string;
  department: string;
  score: number;
  likelihood: Severity;
  impact: Severity;
  status: RiskStatus;
  date: string;
  description?: string;
  mitigation?: string;
}
export interface Framework {
  name: string;
  subtitle: string;
  progress: number;
  controls: number;
  passed: number;
  status: string;
  color: string;
}
export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
}
