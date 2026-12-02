
import mongoose from "mongoose";
import ComplianceFramework from "../models/ComplianceFramework.js";
import OrganizationMember from "../models/OrganizationMember.js";
import AppError from "../utils/AppError.js";
import type { Request } from "express";
import {
  appendAuditLogInTransaction
} from "../utils/createAuditLog.js";


interface CreateFrameworkData {
  organizationId: string;
  name: string;
  code: string;
  version?: string;
  description: string;
  status?: "active" | "inactive" | "archived";
}

const verifyOrganizationAccess = async (organizationId: string,userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(organizationId) ||!mongoose.Types.ObjectId.isValid(userId)
  ) {
    throw new AppError("Invalid organization or user ID", 400);
  }

  const membership = await OrganizationMember.findOne({
    organization: organizationId,
    user: userId,
    status: "active",
    role: { $in: ["owner", "admin", "manager"] }
  });

  if (!membership) {
    throw new AppError("You are not authorized to manage this organization's compliance frameworks",403);
  }

  return membership;
};

export const createComplianceFramework = async (
  data: CreateFrameworkData,
  userId: string,
  req: Request
) => {
  await verifyOrganizationAccess(data.organizationId, userId);

  const normalizedCode = data.code.toUpperCase();

  const existingFramework = await ComplianceFramework.findOne({
    organization: data.organizationId,
    code: normalizedCode
  });

  if (existingFramework) {
    throw new AppError(
      "A framework with this code already exists in this organization",
      409
    );
  }

  const session = await mongoose.startSession();

  try {
    let frameworkId: mongoose.Types.ObjectId | null = null;

    await session.withTransaction(async () => {
      const [framework] = await ComplianceFramework.create(
        [{
          organization: data.organizationId,
          name: data.name,
          code: normalizedCode,
          version: data.version ?? "1.0",
          description: data.description,
          status: data.status ?? "active",
          createdBy: userId
        }],
        { session }
      );

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId: data.organizationId,
          action: "CREATE",
          module: "COMPLIANCE",
          resourceId: framework._id.toString(),
          resourceTitle: framework.name,
          description: `Compliance framework ${framework.name} created`,
          before: null,
          after: {
            name: framework.name,
            code: framework.code,
            version: framework.version,
            description: framework.description,
            status: framework.status
          },
          req
        },
        session
      );

      frameworkId = framework._id;
    });

    if (!frameworkId) {
      throw new AppError("Framework creation failed", 500);
    }

    return await ComplianceFramework.findById(frameworkId);
  } finally {
    await session.endSession();
  }
};

export const getOrganizationFrameworks = async (
  organizationId: string,
  userId: string
) => {
  await verifyOrganizationAccess(organizationId, userId);

  return ComplianceFramework.find({
    organization: organizationId
  })
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 });
};

export const getComplianceFrameworkById = async (
  frameworkId: string,
  userId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(frameworkId)) {
    throw new AppError("Invalid framework ID", 400);
  }

  const framework = await ComplianceFramework.findById(frameworkId)
    .populate("createdBy", "name email");

  if (!framework) {
    throw new AppError("Compliance framework not found", 404);
  }

  await verifyOrganizationAccess(
    framework.organization.toString(),
    userId
  );

  return framework;
};
