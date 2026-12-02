
import mongoose, { type Model } from "mongoose";

import Risk from "../models/Risk.js";
import Compliance from "../models/Compliance.js";
import Audit from "../models/Audit.js";
import AuditFinding from "../models/AuditFinding.js";
import ComplianceAssessment from "../models/ComplianceAssessment.js";
import ComplianceControl from "../models/ComplianceControl.js";
import ComplianceFramework from "../models/ComplianceFramework.js";
import OrganizationMember from "../models/OrganizationMember.js";

import AppError from "../utils/AppError.js";


export const getDashboardSummaryData = async () => {
  const [
    totalRisks,
    openRisks,
    criticalRisks,
    highRisks,
    mediumRisks,
    lowRisks,
    totalCompliance,
    compliant,
    nonCompliant,
    partiallyCompliant,
    notAssessed,
    totalAudits,
    plannedAudits,
    ongoingAudits,
    completedAudits,
    cancelledAudits,
    totalFindings,
    openFindings,
    ongoingFindings,
    resolvedFindings,
    closedFindings,
    criticalFindings,
    highFindings
  ] = await Promise.all([
    Risk.countDocuments(),
    Risk.countDocuments({ status: "open" }),
    Risk.countDocuments({ severity: "critical" }),
    Risk.countDocuments({ severity: "high" }),
    Risk.countDocuments({ severity: "medium" }),
    Risk.countDocuments({ severity: "low" }),

    Compliance.countDocuments(),
    Compliance.countDocuments({ status: "compliant" }),
    Compliance.countDocuments({ status: "non-compliant" }),
    Compliance.countDocuments({ status: "partially-compliant" }),
    Compliance.countDocuments({ status: "not-assessed" }),

    Audit.countDocuments(),
    Audit.countDocuments({ status: "planned" }),
    Audit.countDocuments({ status: "in-progress" }),
    Audit.countDocuments({ status: "completed" }),
    Audit.countDocuments({ status: "cancelled" }),

    AuditFinding.countDocuments(),
    AuditFinding.countDocuments({ status: "open" }),
    AuditFinding.countDocuments({ status: "in-progress" }),
    AuditFinding.countDocuments({ status: "resolved" }),
    AuditFinding.countDocuments({ status: "closed" }),
    AuditFinding.countDocuments({ severity: "critical" }),
    AuditFinding.countDocuments({ severity: "high" })
  ]);

  return {
    risks: {
      total: totalRisks,
      open: openRisks,
      severity: {
        critical: criticalRisks,
        high: highRisks,
        medium: mediumRisks,
        low: lowRisks
      }
    },

    compliance: {
      total: totalCompliance,
      compliant,
      nonCompliant,
      partiallyCompliant,
      notAssessed
    },

    audits: {
      total: totalAudits,
      planned: plannedAudits,
      inProgress: ongoingAudits,
      completed: completedAudits,
      cancelled: cancelledAudits
    },

    findings: {
      total: totalFindings,
      open: openFindings,
      inProgress: ongoingFindings,
      resolved: resolvedFindings,
      closed: closedFindings,
      severity: {
        critical: criticalFindings,
        high: highFindings
      }
    }
  };
};


export const getRiskAnalyticsData = async () => {
  const [severity, status, categories] = await Promise.all([
    Risk.aggregate([
      { $group: { _id: "$severity", count: { $sum: 1 } } }
    ]),

    Risk.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]),

    Risk.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ])
  ]);

  return { severity, status, categories };
};


export const getComplianceAnalyticsData = async () => {
  const [frameworks, statuses] = await Promise.all([
    Compliance.aggregate([
      { $group: { _id: "$framework", count: { $sum: 1 } } }
    ]),

    Compliance.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ])
  ]);

  return { frameworks, statuses };
};


export const getAuditAnalyticsData = async () => {
  const [statuses, frameworks] = await Promise.all([
    Audit.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]),

    Audit.aggregate([
      { $group: { _id: "$framework", count: { $sum: 1 } } }
    ])
  ]);

  return { statuses, frameworks };
};

export const getFindingAnalyticsData = async () => {
  const [severity, statuses] = await Promise.all([
    AuditFinding.aggregate([
      { $group: { _id: "$severity", count: { $sum: 1 } } }
    ]),

    AuditFinding.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ])
  ]);

  return { severity, statuses };
};


const getMonthlyTrends = async (model: Model<any>) => {
  return model.aggregate([
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" }
        },
        total: { $sum: 1 }
      }
    },
    {
      $sort: {
        "_id.year": 1,
        "_id.month": 1
      }
    }
  ]);
};
export const getMonthlyRiskTrendsData = async () =>
  getMonthlyTrends(Risk);

export const getMonthlyAuditTrendsData = async () =>
  getMonthlyTrends(Audit);

export const getMonthlyFindingTrendsData = async () =>
  getMonthlyTrends(AuditFinding);


const verifyOrganizationMembership = async (
  organizationId: string,
  userId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(organizationId)) {
    throw new AppError("A valid organizationId is required", 400);
  }

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new AppError("Invalid user", 401);
  }

  const organizationObjectId =
    new mongoose.Types.ObjectId(organizationId);

  const membership = await OrganizationMember.findOne({
    organization: organizationObjectId,
    user: userId,
    status: "active"
  });

  if (!membership) {
    throw new AppError(
      "You are not an active member of this organization",
      403
    );
  }

  return organizationObjectId;
};

export const getAssessmentComplianceAnalyticsData = async (
  organizationId: string,
  userId: string
) => {
  const organizationObjectId = await verifyOrganizationMembership(
    organizationId,
    userId
  );

  const frameworks = await ComplianceFramework.find({
    organization: organizationObjectId
  }).select("_id name code");

  const frameworkIds = frameworks.map((framework) => framework._id);

  const [totalControls, latestAssessments, recentAssessments] =
    await Promise.all([
      ComplianceControl.countDocuments({
        framework: { $in: frameworkIds }
      }),

      ComplianceAssessment.aggregate([
        {
          $match: {
            organization: organizationObjectId
          }
        },
        {
          $sort: {
            assessmentDate: -1,
            createdAt: -1
          }
        },
        {
          $group: {
            _id: "$control",
            framework: { $first: "$framework" },
            status: { $first: "$status" },
            assessmentDate: { $first: "$assessmentDate" },
            dueDate: { $first: "$dueDate" },
            controlSnapshot: { $first: "$controlSnapshot" }
          }
        }
      ]),

      ComplianceAssessment.find({
        organization: organizationObjectId
      })
        .populate("assessedBy", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .select("-__v")
    ]);

  const compliant = latestAssessments.filter(
    (item) => item.status === "compliant"
  ).length;

  const nonCompliant = latestAssessments.filter(
    (item) => item.status === "non-compliant"
  ).length;

  const partiallyCompliant = latestAssessments.filter(
    (item) => item.status === "partially-compliant"
  ).length;

  const assessedControls = latestAssessments.length;

  const notAssessed = Math.max(
    totalControls - assessedControls,
    0
  );

  const compliancePercentage =
    totalControls > 0
      ? Number(((compliant / totalControls) * 100).toFixed(2))
      : 0;

  const now = new Date();

  const overdueAssessments = latestAssessments.filter(
    (item) =>
      item.dueDate &&
      item.dueDate < now &&
      item.status !== "compliant"
  ).length;

  const frameworkAnalytics = frameworks.map((framework) => {
    const frameworkAssessments = latestAssessments.filter(
      (item) =>
        item.framework.toString() === framework._id.toString()
    );

    const frameworkTotalControls = frameworkAssessments.length;

    const frameworkCompliant = frameworkAssessments.filter(
      (item) => item.status === "compliant"
    ).length;

    const frameworkPercentage =
      frameworkTotalControls > 0
        ? Number(
            (
              (frameworkCompliant / frameworkTotalControls) *
              100
            ).toFixed(2)
          )
        : 0;

    return {
      frameworkId: framework._id,
      name: framework.name,
      code: framework.code,
      assessedControls: frameworkTotalControls,
      compliant: frameworkCompliant,
      compliancePercentage: frameworkPercentage
    };
  });

  return {
    analytics: {
      totalControls,
      assessedControls,
      notAssessed,
      compliant,
      nonCompliant,
      partiallyCompliant,
      compliancePercentage,
      overdueAssessments
    },
    frameworkAnalytics,
    recentAssessments
  };
};


export const getMonthlyComplianceTrendsData = async (
  organizationId: string,
  userId: string
) => {
  const organizationObjectId = await verifyOrganizationMembership(
    organizationId,
    userId
  );

  const now = new Date();

  const startDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1)
  );

  const endDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  );

  const results = await ComplianceAssessment.aggregate([
    {
      $match: {
        organization: organizationObjectId,
        assessmentDate: {
          $gte: startDate,
          $lt: endDate
        }
      }
    },
    {
      $group: {
        _id: {
          month: {
            $dateToString: {
              format: "%Y-%m",
              date: "$assessmentDate",
              timezone: "UTC"
            }
          },
          status: "$status"
        },
        count: { $sum: 1 }
      }
    },
    {
      $sort: {
        "_id.month": 1
      }
    }
  ]);

  const monthlyData = new Map<
    string,
    {
      totalAssessments: number;
      compliant: number;
      nonCompliant: number;
      partiallyCompliant: number;
    }
  >();

  for (const item of results) {
    const month = item._id.month;

    if (!monthlyData.has(month)) {
      monthlyData.set(month, {
        totalAssessments: 0,
        compliant: 0,
        nonCompliant: 0,
        partiallyCompliant: 0
      });
    }

    const monthData = monthlyData.get(month)!;

    monthData.totalAssessments += item.count;

    if (item._id.status === "compliant") {
      monthData.compliant += item.count;
    } else if (item._id.status === "non-compliant") {
      monthData.nonCompliant += item.count;
    } else if (item._id.status === "partially-compliant") {
      monthData.partiallyCompliant += item.count;
    }
  }

  const trends = [];

  for (let i = 0; i < 12; i++) {
    const monthDate = new Date(
      Date.UTC(
        startDate.getUTCFullYear(),
        startDate.getUTCMonth() + i,
        1
      )
    );

    const month = [
      monthDate.getUTCFullYear(),
      String(monthDate.getUTCMonth() + 1).padStart(2, "0")
    ].join("-");

    const data = monthlyData.get(month) ?? {
      totalAssessments: 0,
      compliant: 0,
      nonCompliant: 0,
      partiallyCompliant: 0
    };

    const complianceRate =
      data.totalAssessments > 0
        ? Number(
            (
              (data.compliant / data.totalAssessments) *
              100
            ).toFixed(2)
          )
        : 0;

    trends.push({
      month,
      ...data,
      complianceRate
    });
  }

  return {
    period: "Last 12 months",
    calculation: "Monthly assessment outcomes",
    trends
  };
};
