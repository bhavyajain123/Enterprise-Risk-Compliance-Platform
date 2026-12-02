
import express from "express";

import {analyzeRisks,analyzeCompliance,analyzeAuditInsights,generateRecommendations,chatWithAI,scoreRiskWithML,analyzeTextWithNLP} from "../controllers/aiController.js";

import {protect} from "../middleware/authMiddleware.js";
import {organizationAccess} from "../middleware/organizationAccessMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {aiChatSchema, aiRiskPredictionSchema,nlpAnalysisSchema} from "../validations/aiValidation.js";

const router = express.Router();

router.use("/:organizationId/ai", protect, organizationAccess);
router.post("/:organizationId/ai/risk-analysis", analyzeRisks);
router.post("/:organizationId/ai/compliance-insights", analyzeCompliance);
router.post("/:organizationId/ai/audit-insights", analyzeAuditInsights);
router.post("/:organizationId/ai/recommendations", generateRecommendations);
router.post("/:organizationId/ai/chat",validateRequest(aiChatSchema),chatWithAI);
router.post(
  "/:organizationId/ai/ml-risk-prediction",
  validateRequest(aiRiskPredictionSchema),
  scoreRiskWithML
);
router.post(
  "/:organizationId/ai/nlp-analysis",
  validateRequest(nlpAnalysisSchema),
  analyzeTextWithNLP
);
export default router;
