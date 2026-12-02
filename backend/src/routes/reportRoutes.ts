
import express from "express";
import {
  getDashboardSummary,
  getRiskAnalytics,
  getComplianceAnalytics,
  getAuditAnalytics,
  getFindingAnalytics,
  getMonthlyRiskTrends,
  getMonthlyAuditTrends,
  getMonthlyFindingTrends,
  getMonthlyComplianceTrends,
  getAssessmentComplianceAnalytics
} from "../controllers/dashboardController.js";
import {
  exportRiskReport,
  exportComplianceReport,
  exportAuditReport,
  exportFindingReport,
  exportAssessmentReport,
    exportPdfReport
} from "../controllers/reportController.js";
import {protect} from "../middleware/authMiddleware.js";
import {organizationAccess} from "../middleware/organizationAccessMiddleware.js";

const router = express.Router();

router.use("/:organizationId/reports", protect, organizationAccess);

router.get("/:organizationId/reports/overview", getDashboardSummary);
router.get("/:organizationId/reports/risks", getRiskAnalytics);
router.get("/:organizationId/reports/compliance", getComplianceAnalytics);
router.get("/:organizationId/reports/audits", getAuditAnalytics);
router.get("/:organizationId/reports/findings", getFindingAnalytics);

router.get("/:organizationId/reports/monthly/risks", getMonthlyRiskTrends);
router.get("/:organizationId/reports/monthly/audits", getMonthlyAuditTrends);
router.get("/:organizationId/reports/monthly/findings", getMonthlyFindingTrends);
router.get("/:organizationId/reports/monthly/compliance", getMonthlyComplianceTrends);

router.get("/:organizationId/reports/assessment-compliance", getAssessmentComplianceAnalytics);
router.get("/:organizationId/reports/export/risks", exportRiskReport);
router.get("/:organizationId/reports/export/compliance", exportComplianceReport);
router.get("/:organizationId/reports/export/audits", exportAuditReport);
router.get("/:organizationId/reports/export/findings", exportFindingReport);
router.get("/:organizationId/reports/export/assessments", exportAssessmentReport);
router.get("/:organizationId/reports/export/pdf", exportPdfReport);


export default router;
