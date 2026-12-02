
import mongoose from "mongoose";
import type { Request } from "express";
import { notifyOrganizationAdmins } from "./notificationService.js";
import Risk from "../models/Risk.js";
import AppError from "../utils/AppError.js";
import { appendAuditLogInTransaction } from "../utils/createAuditLog.js";
import redis from "../config/redis.js";

type RiskStatus = "open" | "in-progress" | "mitigated" | "closed";

interface CreateRiskData {
  title: string;
  description: string;
  category: string;
  likelihood: number;
  impact: number;
  createdBy: string;
  organizationId: string;
}

interface UpdateRiskData {
  title?: string;
  description?: string;
  category?: string;
  likelihood?: number;
  impact?: number;
  status?: RiskStatus;
}

interface RiskQuery {
  search?: unknown;
  category?: unknown;
  severity?: unknown;
  status?: unknown;
  page?: unknown;
  limit?: unknown;
}

export const calculateRisk = (likelihood: number, impact: number) => {
  const riskScore = likelihood * impact;

  let severity: "low" | "medium" | "high" | "critical" = "low";

  if (riskScore >= 16) {
    severity = "critical";
  } else if (riskScore >= 11) {
    severity = "high";
  } else if (riskScore >= 6) {
    severity = "medium";
  }

  return { riskScore, severity };
};

export const createRiskRecord = async (
  data: CreateRiskData,
  req: Request
) => {
  const { riskScore, severity } = calculateRisk(
    data.likelihood,
    data.impact
  );

  const session = await mongoose.startSession();
  let createdRiskId: mongoose.Types.ObjectId | null = null;

  try {
    await session.withTransaction(async () => {
      const [risk] = await Risk.create(
        [
          {
            ...data,
            riskScore,
            severity,
            organization: data.organizationId
          }
        ],
        { session }
      );

      await appendAuditLogInTransaction(
        {
          userId: data.createdBy,
          organizationId: data.organizationId,
          action: "CREATE",
          module: "RISK",
          resourceId: risk._id.toString(),
          resourceTitle: risk.title,
          description: `Created a new risk: ${risk.title}`,
          before: null,
          after: risk.toObject() as Record<string, unknown>,
          req
        },
        session
      );

      createdRiskId = risk._id;
    });

    if (!createdRiskId) {
      throw new AppError("Risk creation failed", 500);
    }

    const createdRisk = await Risk.findById(createdRiskId);

    if (!createdRisk) {
      throw new AppError("Created risk could not be retrieved", 500);
    }

    try {
      await notifyOrganizationAdmins(data.organizationId, {
        type: "RISK",
        title: "New Risk Created",
        message: `A new risk "${createdRisk.title}" has been created.`
      });
    } catch (error) {
      console.error("Risk notification failed:", error);
    }

    try {
      await redis.del(`dashboard:summary:${data.organizationId}`);
    } catch (error) {
      console.error("Risk dashboard cache invalidation failed:", error);
    }

    return createdRisk;
  } finally {
    await session.endSession();
  }
};

export const getRiskRecords = async (
  query: RiskQuery,
  organizationId: string
) => {
  const {
    search,
    category,
    severity,
    status,
    page = "1",
    limit = "10"
  } = query;

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (currentPage - 1) * pageSize;

  const filter: Record<string, any> = {
    organization: organizationId
  };

  if (search) {
    filter.$or = [
      { title: { $regex: String(search), $options: "i" } },
      { description: { $regex: String(search), $options: "i" } }
    ];
  }

  if (category) filter.category = String(category);
  if (severity) filter.severity = String(severity);
  if (status) filter.status = String(status);

  const [risks, total] = await Promise.all([
    Risk.find(filter)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize),

    Risk.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return {
    risks,
    pagination: {
      totalRecords: total,
      currentPage,
      pageSize,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1
    }
  };
};

export const getRiskRecordById = async (
  id: string,
  organizationId: string
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid risk ID", 400);
  }

  const risk = await Risk.findOne({
    _id: id,
    organization: organizationId
  }).populate("createdBy", "name email");

  if (!risk) {
    throw new AppError("Risk not found", 404);
  }

  return risk;
};

export const updateRiskRecord = async (
  id: string,
  data: UpdateRiskData,
  userId: string,
  organizationId: string,
  req: Request
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid risk ID", 400);
  }

  const session = await mongoose.startSession();

  let beforeSnapshot: Record<string, unknown> | null = null;

  try {
    await session.withTransaction(async () => {
      const risk = await Risk.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!risk) {
        throw new AppError("Risk not found", 404);
      }

      beforeSnapshot = risk.toObject() as Record<string, unknown>;

      if (data.title !== undefined) {
        if (!data.title.trim()) {
          throw new AppError("Title cannot be empty", 400);
        }

        risk.title = data.title.trim();
      }

      if (data.description !== undefined) {
        if (!data.description.trim()) {
          throw new AppError("Description cannot be empty", 400);
        }

        risk.description = data.description.trim();
      }

      if (data.category !== undefined) {
        if (!data.category.trim()) {
          throw new AppError("Category cannot be empty", 400);
        }

        risk.category = data.category.trim();
      }

      if (data.likelihood !== undefined) {
        if (
          !Number.isInteger(data.likelihood) ||
          data.likelihood < 1 ||
          data.likelihood > 5
        ) {
          throw new AppError("Likelihood must be between 1 and 5", 400);
        }

        risk.likelihood = data.likelihood;
      }

      if (data.impact !== undefined) {
        if (
          !Number.isInteger(data.impact) ||
          data.impact < 1 ||
          data.impact > 5
        ) {
          throw new AppError("Impact must be between 1 and 5", 400);
        }

        risk.impact = data.impact;
      }

      if (data.status !== undefined) {
        const validStatuses: RiskStatus[] = [
          "open",
          "in-progress",
          "mitigated",
          "closed"
        ];

        if (!validStatuses.includes(data.status)) {
          throw new AppError("Invalid risk status", 400);
        }

        risk.status = data.status;
      }

      const { riskScore, severity } = calculateRisk(
        risk.likelihood,
        risk.impact
      );

      risk.riskScore = riskScore;
      risk.severity = severity;

      await risk.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId,
          action: "UPDATE",
          module: "RISK",
          resourceId: risk._id.toString(),
          resourceTitle: risk.title,
          description: `Updated risk: ${risk.title}`,
          before: beforeSnapshot,
          after: risk.toObject() as Record<string, unknown>,
          req
        },
        session
      );
    });

    const updatedRisk = await Risk.findOne({
      _id: id,
      organization: organizationId
    }).populate("createdBy", "name email");

    if (!updatedRisk) {
      throw new AppError("Updated risk could not be retrieved", 500);
    }

    try {
      await redis.del(`dashboard:summary:${organizationId}`);
    } catch (error) {
      console.error("Risk dashboard cache invalidation failed:", error);
    }

    return {
      risk: updatedRisk,
      before: beforeSnapshot
    };
  } finally {
    await session.endSession();
  }
};

export const deleteRiskRecord = async (
  id: string,
  userId: string,
  organizationId: string,
  req: Request
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid risk ID", 400);
  }

  const session = await mongoose.startSession();
  let deletedRisk: Record<string, unknown> | null = null;

  try {
    await session.withTransaction(async () => {
      const risk = await Risk.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!risk) {
        throw new AppError("Risk not found", 404);
      }

      deletedRisk = risk.toObject() as Record<string, unknown>;

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId,
          action: "DELETE",
          module: "RISK",
          resourceId: risk._id.toString(),
          resourceTitle: risk.title,
          description: `Deleted risk: ${risk.title}`,
          before: deletedRisk,
          after: null,
          req
        },
        session
      );

      const deleteResult = await Risk.deleteOne(
        {
          _id: risk._id,
          organization: organizationId
        },
        { session }
      );

      if (deleteResult.deletedCount !== 1) {
        throw new AppError("Risk deletion failed", 500);
      }
    });

    if (!deletedRisk) {
      throw new AppError("Risk deletion failed", 500);
    }

    try {
      await redis.del(`dashboard:summary:${organizationId}`);
    } catch (error) {
      console.error("Risk dashboard cache invalidation failed:", error);
    }

    return deletedRisk;
  } finally {
    await session.endSession();
  }
};

export const getRiskAssessmentData = async (
  organizationId: string
) => {
  const risks = await Risk.find({
    organization: organizationId
  });

  const matrix = Array.from(
    { length: 5 },
    () => Array(5).fill(0)
  );

  const severity = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0
  };

  const status = {
    open: 0,
    inProgress: 0,
    mitigated: 0,
    closed: 0
  };

  risks.forEach((risk) => {
    matrix[risk.likelihood - 1][risk.impact - 1]++;

    severity[risk.severity as keyof typeof severity]++;

    if (risk.status === "open") status.open++;
    else if (risk.status === "in-progress") status.inProgress++;
    else if (risk.status === "mitigated") status.mitigated++;
    else if (risk.status === "closed") status.closed++;
  });

  return {
    totalRisks: risks.length,
    matrix: matrix.map((row, index) => ({
      likelihood: index + 1,
      impactCounts: row
    })),
    severity,
    status
  };
};
