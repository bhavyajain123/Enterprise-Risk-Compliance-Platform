import {Request, Response} from "express";
import mongoose from "mongoose";
import ComplianceAssessment from "../models/ComplianceAssessment.js";
import ComplianceControl from "../models/ComplianceControl.js";
import ComplianceFramework from "../models/ComplianceFramework.js";
import Risk from "../models/Risk.js";
import Compliance from "../models/Compliance.js";
import Audit from "../models/Audit.js";
import AuditFinding from "../models/AuditFinding.js";
import redis from "../config/redis.js";



export const getDashboardSummary = async(req: Request,res: Response) => {
  try {
    const organizationId = res.locals.organizationId;
    const cacheKey = `dashboard:summary:${organizationId}`;
    try {const cacheData = await redis.get(cacheKey);

      console.log(cacheData ?"dashboard cache hit":"dashboard cache miss");
      if (cacheData){return res.status(200).json(JSON.parse(cacheData));}
    } catch (error) {
      console.error("Dashboard cache read error:", error);
    }

    const [
      totalRisks, openRisks, criticalRisks, highRisks, mediumRisks, lowRisks,
      totalCompliance, compliant, nonCompliant, partiallyCompliant, notAssessed,
      totalAudits, plannedAudits, ongoingAudits, completedAudits, cancelledAudits,
      findingStats] = await Promise.all([
      Risk.countDocuments({ organization: organizationId }),
      Risk.countDocuments({organization: organizationId, status: "open" }),
      Risk.countDocuments({organization: organizationId,severity: "critical" }),
      Risk.countDocuments({organization: organizationId,severity: "high" }),
      Risk.countDocuments({organization: organizationId,severity: "medium" }),
      Risk.countDocuments({organization: organizationId, severity: "low" }),

      Compliance.countDocuments({ organization: organizationId }),
      Compliance.countDocuments({ organization: organizationId, status: "compliant" }),
      Compliance.countDocuments({ organization: organizationId, status: "non-compliant" }),
      Compliance.countDocuments({ organization: organizationId, status: "partially-compliant" }),
      Compliance.countDocuments({ organization: organizationId, status: "not-assessed" }),

      Audit.countDocuments({organization: organizationId }),
      Audit.countDocuments({organization: organizationId, status: "planned" }),
      Audit.countDocuments({ organization: organizationId, status: "in-progress" }),
      Audit.countDocuments({ organization: organizationId, status: "completed" }),
      Audit.countDocuments({ organization: organizationId, status: "cancelled" }),

      AuditFinding.aggregate([
        {
          $lookup: {from: "audits",localField: "audit",foreignField: "_id",as: "audit"}
        },
        { $unwind: "$audit"},
        {
          $match:{
            "audit.organization": new mongoose.Types.ObjectId(organizationId)
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            open: {
              $sum: {$cond: [{ $eq: ["$status", "open"] }, 1, 0]}
            },
            inProgress:{
              $sum: {$cond: [{ $eq: ["$status", "in-progress"]}, 1, 0] }
            },
            resolved: {
              $sum: { $cond: [{ $eq:["$status", "resolved"]}, 1, 0] }
            },
            closed: {
              $sum: { $cond:[{ $eq: ["$status", "closed"]}, 1, 0] }
            },
            critical: {
              $sum: {$cond:[{ $eq:["$severity", "critical"]}, 1, 0] }
            },
            high: {
              $sum: {$cond: [{ $eq: ["$severity", "high"] }, 1, 0] }
            }
          }
        }
      ])
    ]);

    const findings = findingStats[0] ||{
      total: 0,
      open: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      critical: 0,
      high: 0
    };

    const responseData ={success: true,
      risks:{
        total: totalRisks,
        open: openRisks,
        severity: {critical: criticalRisks,high: highRisks,medium: mediumRisks,low: lowRisks}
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
        total: findings.total,
        open: findings.open,
        inProgress: findings.inProgress,
        resolved: findings.resolved,
        closed: findings.closed,
        severity: {
          critical: findings.critical,
          high: findings.high
        }
      }
    };
    try {
      const result = await redis.set(
        cacheKey,
        JSON.stringify(responseData),
        "EX",
        60
      );

      console.log("Dashboard cache write:", result);
      console.log("Dashboard cache TTL:", await redis.ttl(cacheKey));
    } catch (error) {
      console.error("Dashboard cache write error:", error);
    }

    return res.status(200).json(responseData);

} catch (error) {
  console.error("Dashboard summary error:", error);

  return res.status(500).json({
    success: false,
    message: "Unable to fetch dashboard summary"
  });
}
};

export const getRiskAnalytics = async (req: Request, res: Response) => {
  try {
    const organizationId = res.locals.organizationId;

    const match = {
      organization: new mongoose.Types.ObjectId(organizationId)
    };

    const [severity, status, categories] = await Promise.all([
      Risk.aggregate([
        { $match: match },
        { $group: { _id: "$severity", count: { $sum: 1 } } }
      ]),

      Risk.aggregate([
        { $match: match },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),

      Risk.aggregate([
        { $match: match },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    return res.status(200).json({
      success: true,
      severity,
      status,
      categories
    });
  } catch (error) {
    console.error("Risk analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch risk analytics"
    });
  }
};
export const getComplianceAnalytics = async (req: Request, res: Response) => {
  try {
    const organizationId = new mongoose.Types.ObjectId(
      res.locals.organizationId
    );

    const [frameworks, statuses] = await Promise.all([
      Compliance.aggregate([
        { $match: { organization: organizationId } },
        { $group: { _id: "$framework", count: { $sum: 1 } } }
      ]),

      Compliance.aggregate([
        { $match: { organization: organizationId } },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ])
    ]);

    return res.status(200).json({
      success: true,
      frameworks,
      statuses
    });
  } catch (error) {
    console.error("Compliance analytics error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch compliance analytics"
    });
  }
};
export const getAuditAnalytics = async (req: Request, res: Response) => {
  try {
    const organizationId = new mongoose.Types.ObjectId(
      res.locals.organizationId
    );

    const [statuses, frameworks] = await Promise.all([
      Audit.aggregate([
        { $match: { organization: organizationId } },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),

      Audit.aggregate([
        { $match: { organization: organizationId } },
        { $group: { _id: "$framework", count: { $sum: 1 } } }
      ])
    ]);

    return res.status(200).json({
      success: true,
      statuses,
      frameworks
    });
  } catch (error) {
    console.error("Audit analytics error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch audit analytics"
    });
  }
};
export const getFindingAnalytics = async (req: Request, res: Response) => {
  try {
    const organizationId = new mongoose.Types.ObjectId(
      res.locals.organizationId
    );

    const pipeline = [
      {
        $lookup: {
          from: "audits",
          localField: "audit",
          foreignField: "_id",
          as: "audit"
        }
      },
      { $unwind: "$audit" },
      { $match: { "audit.organization": organizationId } }
    ];

    const [severity, statuses] = await Promise.all([
      AuditFinding.aggregate([
        ...pipeline,
        { $group: { _id: "$severity", count: { $sum: 1 } } }
      ]),

      AuditFinding.aggregate([
        ...pipeline,
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ])
    ]);

    return res.status(200).json({
      success: true,
      severity,
      statuses
    });
  } catch (error) {
    console.error("Finding analytics error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch finding analytics"
    });
  }
};

export const getMonthlyRiskTrends = async (
  req: Request,
  res: Response
) => {
  try {
    const organizationId = new mongoose.Types.ObjectId(
      res.locals.organizationId
    );

    const trends = await Risk.aggregate([
      {
        $match: {
          organization: organizationId
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },

          critical: {
            $sum: {
              $cond: [
                { $eq: [{ $toLower: "$severity" }, "critical"] },
                1,
                0
              ]
            }
          },

          high: {
            $sum: {
              $cond: [
                { $eq: [{ $toLower: "$severity" }, "high"] },
                1,
                0
              ]
            }
          },

          medium: {
            $sum: {
              $cond: [
                { $eq: [{ $toLower: "$severity" }, "medium"] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1
        }
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          critical: 1,
          high: 1,
          medium: 1
        }
      }
    ]);

    return res.status(200).json({
      success: true,
      trends
    });

  } catch (error) {
    console.error("Monthly risk trends error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch monthly risk trends"
    });
  }
};

export const getMonthlyAuditTrends = async (
  req: Request,
  res: Response
) => {
  try {
    const organizationId = new mongoose.Types.ObjectId(
      res.locals.organizationId
    );

    const trends = await Audit.aggregate([
      {
        $match: { organization: organizationId }
      },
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

    return res.status(200).json({
      success: true,
      trends
    });

  } catch (error) {
    console.error("Monthly audit trends error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch monthly audit trends"
    });
  }
};
export const getMonthlyFindingTrends = async (
  req: Request,
  res: Response
) => {
  try {
    const organizationId = new mongoose.Types.ObjectId(
      res.locals.organizationId
    );

    const trends = await AuditFinding.aggregate([
      {
        $lookup: {
          from: "audits",
          localField: "audit",
          foreignField: "_id",
          as: "audit"
        }
      },
      { $unwind: "$audit" },
      {
        $match: {
          "audit.organization": organizationId
        }
      },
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

    return res.status(200).json({
      success: true,
      trends
    });

  } catch (error) {
    console.error("Monthly finding trends error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch monthly finding trends"
    });
  }
};

export const getAssessmentComplianceAnalytics = async (
  req: Request,
  res: Response
) => {
  try {
    const organizationObjectId = new mongoose.Types.ObjectId(
  res.locals.organizationId
);

    const frameworks = await ComplianceFramework.find({
      organization: organizationObjectId
    }).select("_id name code");

    const frameworkIds = frameworks.map((framework) => framework._id);

    const [
      totalControls,
      latestAssessments,
      recentAssessments
    ] = await Promise.all([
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

    return res.status(200).json({
      success: true,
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
    });

  } catch (error) {
    console.error("Assessment compliance analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch assessment compliance analytics"
    });
  }
};


export const getMonthlyComplianceTrends = async (
  req: Request,
  res: Response
) => {
  try {
   const organizationObjectId = new mongoose.Types.ObjectId(
  res.locals.organizationId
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

    return res.status(200).json({
      success: true,
      period: "Last 12 months",
      calculation: "Monthly assessment outcomes",
      trends
    });

  } catch (error) {
    console.error("Monthly compliance trends error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch monthly compliance trends"
    });
  }
};
