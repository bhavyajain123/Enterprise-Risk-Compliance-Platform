
import type { Request } from "express";
import mongoose from "mongoose";
import { createHash } from "crypto";

import AuditLog from "../models/AuditLog.js";
import AuditChainState from "../models/AuditChainState.js";

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "DOWNLOAD";

export type AuditModule =
  | "RISK"
  | "COMPLIANCE"
  | "AUDIT"
  | "AUDIT_FINDING"
  | "DOCUMENT"
  | "FRAUD"
  | "INCIDENT";

export interface AuditLogInput {
  userId: string;
  organizationId?: string;
  action: AuditAction;
  module: AuditModule;
  resourceId: string;
  resourceTitle: string;
  description: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  req: Request;
}

const GENESIS_HASH = "GENESIS";

export const appendAuditLogInTransaction = async (
  data: AuditLogInput,
  session: mongoose.ClientSession
) => {
  if (
    !mongoose.isValidObjectId(data.userId) ||
    !mongoose.isValidObjectId(data.resourceId)
  ) {
    throw new Error("Invalid audit log user or resource ID");
  }

  if (
    data.organizationId !== undefined &&
    !mongoose.isValidObjectId(data.organizationId)
  ) {
    throw new Error("Invalid audit log organization ID");
  }

  const userId = new mongoose.Types.ObjectId(data.userId);
  const resourceId = new mongoose.Types.ObjectId(data.resourceId);

  const organizationId = data.organizationId
    ? new mongoose.Types.ObjectId(data.organizationId)
    : null;

  const hashVersion = organizationId ? 2 : 1;

  const state = await AuditChainState.findOneAndUpdate(
    { _id: "audit-log-chain" },
    { $inc: { lastSequence: 1 } },
    {
      new: true,
      session
    }
  );

  if (!state) {
    throw new Error(
      "Audit chain state is missing. Initialize or repair the chain before writing logs."
    );
  }

  const sequence = state.lastSequence;
  const previousHash = state.lastHash ?? GENESIS_HASH;

  const changes = {
    before: data.before ?? null,
    after: data.after ?? null
  };

  const ipAddress = data.req.ip ?? null;
  const userAgent = data.req.get("user-agent") ?? null;
  const createdAt = new Date();

  const basePayload = {
    user: userId.toString(),
    action: data.action,
    module: data.module,
    resourceId: resourceId.toString(),
    resourceTitle: data.resourceTitle,
    description: data.description,
    changes,
    ipAddress,
    userAgent,
    createdAt: createdAt.toISOString(),
    previousHash
  };

  const hashPayload =
    hashVersion === 2
      ? {
          ...basePayload,
          hashVersion: 2,
          organization: organizationId!.toString()
        }
      : basePayload;

  const currentHash = createHash("sha256")
    .update(JSON.stringify(hashPayload))
    .digest("hex");

  const [auditLog] = await AuditLog.create(
    [
      {
        user: userId,
        organization: organizationId,
        hashVersion,
        action: data.action,
        module: data.module,
        resourceId,
        resourceTitle: data.resourceTitle,
        description: data.description,
        changes,
        ipAddress,
        userAgent,
        createdAt,
        sequence,
        previousHash,
        currentHash
      }
    ],
    { session }
  );

  state.lastHash = currentHash;
  await state.save({ session });

  return auditLog;
};

const createAuditLog = async (data: AuditLogInput) => {
  const session = await mongoose.startSession();

  try {
    let createdLogId: mongoose.Types.ObjectId | null = null;

    await session.withTransaction(async () => {
      const auditLog = await appendAuditLogInTransaction(
        data,
        session
      );

      createdLogId = auditLog._id;
    });

    return createdLogId;
  } finally {
    await session.endSession();
  }
};

export default createAuditLog;
