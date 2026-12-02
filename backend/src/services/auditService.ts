
import Audit from "../models/Audit.js";
import mongoose from "mongoose";
import type {Request} from "express";
import AppError from "../utils/AppError.js";
import {appendAuditLogInTransaction} from "../utils/createAuditLog.js";
import redis from "../config/redis.js";

type AuditData = {
  title: string;
  framework: "ISO 27001" | "GDPR" | "DPDP" | "SOC 2";
  scope: string;
  auditor: string;
  startDate: string | Date;
  endDate: string | Date;
  findings?: string;
  createdBy: string;
  organizationId: string;
};

type AuditFilters = {
  search?: string;
  framework?: string;
  status?: string;
  page?: string;
  limit?: string;
};

export const createAuditRecord = async (
  data: AuditData,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    let createdAudit: any = null;

    await session.withTransaction(async () => {
      const [audit] = await Audit.create(
        [
          {
            ...data,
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
          module: "AUDIT",
          resourceId: audit._id.toString(),
          resourceTitle: audit.title,
          description: `Created a new audit: ${audit.title}`,
          after: audit.toObject(),
          req
        },
        session
      );

      createdAudit = audit;
    });

    if (createdAudit) {
      try {
        await redis.del(
          `dashboard:summary:${data.organizationId}`
        );
      } catch (error) {
        console.error(
          "Audit dashboard cache invalidation failed:",
          error
        );
      }
    }

    return createdAudit;
  } finally {
    await session.endSession();
  }
};

export const getAuditRecords = async (
  filters: AuditFilters,
  organizationId: string
) => {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(filters.limit) || 10)
  );

  const query: Record<string, unknown> = {
    organization: organizationId
  };

  if (filters.search) {
    query.$or = [
      { title: { $regex: filters.search, $options: "i" } },
      { scope: { $regex: filters.search, $options: "i" } }
    ];
  }

  if (filters.framework) {
    query.framework = filters.framework;
  }

  if (filters.status) {
    query.status = filters.status;
  }

  const [audits, totalRecords] = await Promise.all([
    Audit.find(query)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),

    Audit.countDocuments(query)
  ]);

  const totalPages = Math.ceil(totalRecords / limit);

  return {
    audits,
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

export const getAuditRecordById = async (
  id: string,
  organizationId: string
) => {
  return Audit.findOne({
    _id: id,
    organization: organizationId
  }).populate("createdBy", "name email");
};

export const updateAuditRecord = async (
  id: string,
  updates: Record<string, unknown>,
  userId: string,
  organizationId: string,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    let updatedAudit: any = null;

    await session.withTransaction(async () => {
      const audit = await Audit.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!audit) return;

      const before = audit.toObject();

      Object.assign(audit, updates);

      if (audit.endDate < audit.startDate) {
        throw new AppError(
          "End date cannot be before start date",
          400
        );
      }

      await audit.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId,
          action: "UPDATE",
          module: "AUDIT",
          resourceId: audit._id.toString(),
          resourceTitle: audit.title,
          description: `Updated audit: ${audit.title}`,
          before,
          after: audit.toObject(),
          req
        },
        session
      );

      updatedAudit = audit;
    });

    if (updatedAudit) {
      try {
        await redis.del(
          `dashboard:summary:${organizationId}`
        );
      } catch (error) {
        console.error(
          "Audit dashboard cache invalidation failed:",
          error
        );
      }
    }

    return updatedAudit;
  } finally {
    await session.endSession();
  }
};

export const deleteAuditRecord = async (
  id: string,
  userId: string,
  organizationId: string,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    let deletedAudit: any = null;

    await session.withTransaction(async () => {
      const audit = await Audit.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!audit) return;

      const before = audit.toObject();

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId,
          action: "DELETE",
          module: "AUDIT",
          resourceId: audit._id.toString(),
          resourceTitle: audit.title,
          description: `Deleted audit: ${audit.title}`,
          before,
          after: null,
          req
        },
        session
      );

      await Audit.deleteOne(
        {
          _id: audit._id,
          organization: organizationId
        },
        { session }
      );

      deletedAudit = audit;
    });

    if (deletedAudit) {
      try {
        await redis.del(
          `dashboard:summary:${organizationId}`
        );
      } catch (error) {
        console.error(
          "Audit dashboard cache invalidation failed:",
          error
        );
      }
    }

    return deletedAudit;
  } finally {
    await session.endSession();
  }
};
