import express from "express";
import {getDashboardSummary,getRiskAnalytics, getComplianceAnalytics, getAuditAnalytics,getFindingAnalytics,getMonthlyRiskTrends,getMonthlyAuditTrends,getMonthlyFindingTrends,getMonthlyComplianceTrends} from "../controllers/dashboardController.js";
import {protect} from "../middleware/authMiddleware.js";
import {getAssessmentComplianceAnalytics} from "../controllers/dashboardController.js";
import { organizationAccess } from "../middleware/organizationAccessMiddleware.js";

const router = express.Router();
router.use("/:organizationId/dashboard", protect, organizationAccess);

router.get("/:organizationId/dashboard/summary", getDashboardSummary);
router.get("/:organizationId/dashboard/risk-analytics", getRiskAnalytics);
router.get("/:organizationId/dashboard/compliance-analytics", getComplianceAnalytics);
router.get("/:organizationId/dashboard/audit-analytics", getAuditAnalytics);
router.get("/:organizationId/dashboard/finding-analytics", getFindingAnalytics);
router.get("/:organizationId/dashboard/monthly-risk-trends", getMonthlyRiskTrends);
router.get("/:organizationId/dashboard/monthly-audit-trends", getMonthlyAuditTrends);
router.get("/:organizationId/dashboard/monthly-finding-trends", getMonthlyFindingTrends);
router.get("/:organizationId/dashboard/assessment-compliance-analytics", getAssessmentComplianceAnalytics);
router.get("/:organizationId/dashboard/monthly-compliance-trends", getMonthlyComplianceTrends);
export default router;
