
import {z} from "zod";

export const aiChatSchema = z.object({
  message: z.string().trim().min(2).max(2000)
});

export const aiRiskPredictionSchema = z.object({
  likelihood: z.number().int().min(1).max(5),
  impact: z.number().int().min(1).max(5),
  control_effectiveness: z.number().min(0).max(1).optional(),
  exposure_days: z.number().min(0).optional(),
  financial_exposure: z.number().min(0).optional(),
  incident_count: z.number().int().min(0).optional()
});
export const nlpAnalysisSchema = z.object({
  text: z.string().trim().min(3).max(100000)
});