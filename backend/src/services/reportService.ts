
import Risk from "../models/Risk.js";
import Compliance from "../models/Compliance.js";
import Audit from "../models/Audit.js";
import AuditFinding from "../models/AuditFinding.js";
import ComplianceAssessment from "../models/ComplianceAssessment.js";
import Organization from "../models/Organization.js";

export type ReportDateRange = {
  from?: Date;
  to?: Date;
};

const getDateFilter = (field: string, range?: ReportDateRange) => {
  if (!range?.from && !range?.to) return {};

  const dateCondition: Record<string, Date> = {};

  if (range.from) {
    dateCondition.$gte = range.from;
  }

  if (range.to) {
    const endDate = new Date(range.to);
    endDate.setUTCDate(endDate.getUTCDate() + 1);
    dateCondition.$lt = endDate;
  }

  return { [field]: dateCondition };
};

export const getRiskReport = async (
  organizationId: string,
  range?: ReportDateRange
) => {
  return Risk.find({
    organization: organizationId,
    ...getDateFilter("createdAt", range)
  })
    .select("title description category likelihood impact riskScore severity status createdAt")
    .sort({ createdAt: -1 })
    .lean();
};

export const getComplianceReport = async (
  organizationId: string,
  range?: ReportDateRange
) => {
  return Compliance.find({
    organization: organizationId,
    ...getDateFilter("createdAt", range)
  })
    .select("title framework category description control status dueDate createdAt")
    .sort({ createdAt: -1 })
    .lean();
};

export const getAuditReport = async (
  organizationId: string,
  range?: ReportDateRange
) => {
  return Audit.find({
    organization: organizationId,
    ...getDateFilter("createdAt", range)
  })
    .select("title framework scope auditor startDate endDate findings status createdAt")
    .sort({ createdAt: -1 })
    .lean();
};

export const getFindingReport = async (
  organizationId: string,
  range?: ReportDateRange
) => {
  const auditIds = await Audit.distinct("_id", {
    organization: organizationId
  });

  return AuditFinding.find({
    ...getDateFilter("createdAt", range)
  })
    .where("audit")
    .in(auditIds)
    .select("audit title description severity evidence correctiveAction assignedTo dueDate status createdAt")
    .populate("audit", "title framework")
    .sort({ createdAt: -1 })
    .lean();
};

export const getAssessmentReport = async (
  organizationId: string,
  range?: ReportDateRange
) => {
  return ComplianceAssessment.find({
    organization: organizationId,
    ...getDateFilter("assessmentDate", range)
  })
    .select("framework controlSnapshot status assessmentDate dueDate remarks recommendations assessedBy createdAt")
    .populate("framework", "name code")
    .populate("assessedBy", "name email")
    .sort({ assessmentDate: -1 })
    .lean();
};

export const getOrganizationReportData = async (
  organizationId: string,
  range?: ReportDateRange
) => {
  const [
    organization,
    risks,
    compliance,
    audits,
    findings,
    assessments
  ] = await Promise.all([
    Organization.findById(organizationId).select("name"),
    getRiskReport(organizationId, range),
    getComplianceReport(organizationId, range),
    getAuditReport(organizationId, range),
    getFindingReport(organizationId, range),
    getAssessmentReport(organizationId, range)
  ]);

  if (!organization) {
    throw new Error("Organization not found");
  }

  return {
    organization,
    generatedAt: new Date(),
    summary: {
      totalRisks: risks.length,
      totalCompliance: compliance.length,
      totalAudits: audits.length,
      totalFindings: findings.length,
      totalAssessments: assessments.length
    },
    risks,
    compliance,
    audits,
    findings,
    assessments
  };
};
