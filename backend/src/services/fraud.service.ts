
import mongoose from "mongoose";
import type { Request } from "express";

import Fraud from "../models/fraud.model.js";
import OrganizationMember from "../models/OrganizationMember.js";
import { appendAuditLogInTransaction } from "../utils/createAuditLog.js";
import AppError from "../utils/AppError.js";

type FraudData = {
  title: string;
  description: string;
  category: string;
  severity?: string;
  evidence?: string[];
};

type FraudFilters = {
  search?: string;
  status?: string;
  severity?: string;
  category?: string;
  page?: string;
  limit?: string;
};

const checkAssignee = async (
  organizationId: string,
  userId: string,
  session?: mongoose.ClientSession
) => {
  const member = await OrganizationMember.findOne({
    organization: organizationId,
    user: userId,
    status: "active"
  }).session(session ?? null);

  if (!member) {
    throw new AppError("Assigned investigator is not an active organization member", 400);
  }
};

export const createFraud = async (
  organizationId: string,
  userId: string,
  data: FraudData,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    const fraud = await session.withTransaction(async () => {
const createdFraud = new Fraud({
  ...data,
  organization: organizationId,
  reportedBy: userId
});

await createdFraud.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "CREATE",
          module: "FRAUD",
          resourceId: createdFraud._id.toString(),
          resourceTitle: createdFraud.title,
          description: `Reported a fraud incident: ${createdFraud.title}`,
          after: createdFraud.toObject(),
          req
        },
        session
      );

      return createdFraud;
    });

    return fraud;
  } finally {
    await session.endSession();
  }
};

export const getFrauds = async (
  organizationId: string,
  filters: FraudFilters
) => {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));

  const query: Record<string, unknown> = {
    organization: organizationId
  };

  if (filters.search) {
    const search = filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } }
    ];
  }

  if (filters.status) query.status = filters.status;
  if (filters.severity) query.severity = filters.severity;
  if (filters.category) query.category = filters.category;

  const [frauds, totalRecords] = await Promise.all([
    Fraud.find(query)
      .populate("reportedBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),

    Fraud.countDocuments(query)
  ]);

  const totalPages = Math.ceil(totalRecords / limit);

  return {
    frauds,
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

export const getFraudById = async (
  organizationId: string,
  fraudId: string
) => {
  const fraud = await Fraud.findOne({
    _id: fraudId,
    organization: organizationId
  })
    .populate("reportedBy", "name email")
    .populate("assignedTo", "name email");

  if (!fraud) {
    throw new AppError("Fraud report not found", 404);
  }

  return fraud;
};

export const updateFraud = async (
  organizationId: string,
  fraudId: string,
  userId: string,
  updates: Record<string, unknown>,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    const fraud = await session.withTransaction(async () => {
      const existingFraud = await Fraud.findOne({
        _id: fraudId,
        organization: organizationId
      }).session(session);

      if (!existingFraud) {
        throw new AppError("Fraud report not found", 404);
      }

      const before = existingFraud.toObject();

      if (updates.assignedTo) {
        await checkAssignee(
          organizationId,
          String(updates.assignedTo),
          session
        );
      }

      Object.assign(existingFraud, updates);
      await existingFraud.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "UPDATE",
          module: "FRAUD",
          resourceId: existingFraud._id.toString(),
          resourceTitle: existingFraud.title,
          description: `Updated fraud report: ${existingFraud.title}`,
          before,
          after: existingFraud.toObject(),
          req
        },
        session
      );

      return existingFraud;
    });

    return fraud;
  } finally {
    await session.endSession();
  }
};

export const deleteFraud = async (
  organizationId: string,
  fraudId: string,
  userId: string,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    const fraud = await session.withTransaction(async () => {
      const existingFraud = await Fraud.findOne({
        _id: fraudId,
        organization: organizationId
      }).session(session);

      if (!existingFraud) {
        throw new AppError("Fraud report not found", 404);
      }

      const before = existingFraud.toObject();

      await existingFraud.deleteOne({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "DELETE",
          module: "FRAUD",
          resourceId: existingFraud._id.toString(),
          resourceTitle: existingFraud.title,
          description: `Deleted fraud report: ${existingFraud.title}`,
          before,
          req
        },
        session
      );

      return existingFraud;
    });

    return fraud;
  } finally {
    await session.endSession();
  }
};
