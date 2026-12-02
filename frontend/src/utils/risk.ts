import type { Severity } from "../types";
export function calculateRiskScore(likelihood: number, impact: number) {
  return Math.max(0, Math.min(100, Math.round(likelihood * impact * 4)));
}
export function scoreSeverity(score: number): Severity {
  return score >= 85
    ? "Critical"
    : score >= 65
      ? "High"
      : score >= 35
        ? "Medium"
        : "Low";
}
