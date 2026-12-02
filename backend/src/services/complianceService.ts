
import Compliance from "../models/Compliance.js";
import mongoose from "mongoose";
import type { Request } from "express";
import AppError from "../utils/AppError.js";
import { appendAuditLogInTransaction } from "../utils/createAuditLog.js";
import redis from "../config/redis.js";


type ComplianceData = {
  title: string;
  framework: "ISO 27001" | "GDPR" | "DPDP" | "SOC 2";
  category: string;
  description: string;
  control: string;
  status?: "compliant" | "non-compliant" | "partially-compliant" | "not-assessed";
  dueDate?: string;
  createdBy: string
  organizationId: string;
};


export const createComplianceRecord = async (
  data: ComplianceData,
  req: Request
) => {
  const session = await mongoose.startSession();
  let complianceId: mongoose.Types.ObjectId | null = null;

  try {
    await session.withTransaction(async () => {
      const compliance = new Compliance({
        ...data,
        organization: data.organizationId,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined
      });

      await compliance.save({ session });

      await appendAuditLogInTransaction(
        {
          userId: data.createdBy,
          action: "CREATE",
          module: "COMPLIANCE",
          resourceId: compliance._id.toString(),
          resourceTitle: compliance.title,
          description: `Created a new compliance record: ${compliance.title}`,
          before: null,
          after: compliance.toObject() as Record<string, unknown>,
          req
        },
        session
      );

      complianceId = compliance._id;
    });

    if (!complianceId) {
      throw new AppError("Compliance creation failed", 500);
    }

    const created = await Compliance.findById(complianceId);

    if (!created) {
      throw new AppError("Created compliance could not be retrieved", 500);
    }

try {
  await redis.del(`dashboard:summary:${data.organizationId}`);
} catch (error) {
  console.error("Compliance dashboard cache invalidation failed:", error);
}

return created;
  } finally {
    await session.endSession();
  }
};

export const getComplianceRecords = async (
  filters: {
    search?: string;
    framework?: string;
    category?: string;
    status?: string;
    page?: string;
    limit?: string;
  },
  organizationId: string
) => {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));

  const query: Record<string, unknown> = {
    organization: organizationId
  };

  if (filters.search) {
    query.$or = [
      { title: { $regex: filters.search, $options: "i" } },
      { description: { $regex: filters.search, $options: "i" } }
    ];
  }

  if (filters.framework) query.framework = filters.framework;
  if (filters.category) query.category = filters.category;
  if (filters.status) query.status = filters.status;

  const [compliance, totalRecords] = await Promise.all([
    Compliance.find(query)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Compliance.countDocuments(query)
  ]);

  const totalPages = Math.ceil(totalRecords / limit);

  return {
    compliance,
    pagination: {
      totalRecords,
      currentPage: page,
      pageSize: limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    }
  };
};

export const getComplianceRecordById = async (
  id: string,
  organizationId: string
) => {
  return Compliance.findOne({
    _id: id,
    organization: organizationId
  }).populate("createdBy", "name email");
};

export const updateComplianceRecord = async (
  id: string,
  updates: Record<string, unknown>,
  organizationId: string,
  userId: string,
  req: Request
) => {
  const session = await mongoose.startSession();
  let beforeSnapshot: Record<string, unknown> | null = null;

  try {
    await session.withTransaction(async () => {
      const compliance = await Compliance.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!compliance) {
        throw new AppError("Compliance record not found", 404);
      }

    beforeSnapshot = compliance.toObject() as Record<string, unknown>;

const allowedFields = [
  "title",
  "framework",
  "category",
  "description",
  "control",
  "status",
  "dueDate"
] as const;

for (const field of allowedFields) {
  if (updates[field] !== undefined && field !== "dueDate") {
    (compliance as any)[field] = updates[field];
  }
}

if (updates.dueDate !== undefined) {
  compliance.dueDate = updates.dueDate
    ? new Date(String(updates.dueDate))
    : undefined;
}

await compliance.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "UPDATE",
          module: "COMPLIANCE",
          resourceId: compliance._id.toString(),
          resourceTitle: compliance.title,
          description: `Updated compliance record: ${compliance.title}`,
          before: beforeSnapshot,
          after: compliance.toObject() as Record<string, unknown>,
          req
        },
        session
      );
    });

    const updated = await Compliance.findOne({
      _id: id,
      organization: organizationId
    }).populate("createdBy", "name email");

    if (!updated) {
      throw new AppError("Updated compliance could not be retrieved", 500);
    }
try {
  await redis.del(`dashboard:summary:${organizationId}`);
} catch (error) {
  console.error("Compliance dashboard cache invalidation failed:", error);
}

return updated;
  } finally {
    await session.endSession();
  }
};

export const deleteComplianceRecord = async (
  id: string,
  organizationId: string,
  userId: string,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    let deletedCompliance: Record<string, unknown> | null = null;

    await session.withTransaction(async () => {
      const compliance = await Compliance.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!compliance) {
        throw new AppError("Compliance record not found", 404);
      }

      deletedCompliance = compliance.toObject() as Record<string, unknown>;

      await appendAuditLogInTransaction(
        {
          userId,
          action: "DELETE",
          module: "COMPLIANCE",
          resourceId: compliance._id.toString(),
          resourceTitle: compliance.title,
          description: `Deleted compliance record: ${compliance.title}`,
          before: deletedCompliance,
          after: null,
          req
        },
        session
      );

      await Compliance.deleteOne(
        { _id: compliance._id, organization: organizationId },
        { session }
      );
    });

try {
  await redis.del(`dashboard:summary:${organizationId}`);
} catch (error) {
  console.error("Compliance dashboard cache invalidation failed:", error);
}

return deletedCompliance;
  } finally {
    await session.endSession();
  }
};

