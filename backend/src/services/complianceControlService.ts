
import mongoose from "mongoose";
import ComplianceControl from "../models/ComplianceControl.js";
import ComplianceFramework from "../models/ComplianceFramework.js";
import OrganizationMember from "../models/OrganizationMember.js";
import AppError from "../utils/AppError.js";
import type { Request } from "express";
import {appendAuditLogInTransaction} from "../utils/createAuditLog.js";
interface CreateControlData {
  frameworkId: string;
  controlId: string;
  title: string;
  category: string;
  description: string;
  mandatory?: boolean;
  guidance?: string;
}

const verifyFrameworkAccess = async (
  frameworkId: string,
  
  userId: string,
) => {
  if (
    !mongoose.Types.ObjectId.isValid(frameworkId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    throw new AppError("Invalid framework or user ID", 400);
  }

  const framework = await ComplianceFramework.findById(frameworkId);

  if (!framework) {
    throw new AppError("Compliance framework not found", 404);
  }

const membership = await OrganizationMember.findOne({
  organization: framework.organization,
  user: userId,
  status: "active",
  role: { $in: ["owner", "admin", "manager"] }
});

  if (!membership) {
    throw new AppError(
      "You are not authorized to manage controls in this framework",
      403
    );
  }

  return framework;
};
const getControlSnapshot = (control: any) => ({
  controlId: control.controlId,
  title: control.title,
  category: control.category,
  description: control.description,
  mandatory: control.mandatory,
  guidance: control.guidance
});


export const createComplianceControl = async (
  data: CreateControlData,
  userId: string,
  req: Request
) => {
  const session = await mongoose.startSession();
  let createdControlId: mongoose.Types.ObjectId | null = null;

  try {
    await session.withTransaction(async () => {
      const framework = await verifyFrameworkAccess(
        data.frameworkId,
        userId
      );

      const normalizedControlId = data.controlId.toUpperCase();

      const existingControl = await ComplianceControl.findOne({
        framework: framework._id,
        controlId: normalizedControlId
      }).session(session);

      if (existingControl) {
        throw new AppError(
          "This control ID already exists in this framework",
          409
        );
      }

      const controlId = new mongoose.Types.ObjectId();

      const [control] = await ComplianceControl.create(
        [
          {
            _id: controlId,
            framework: framework._id,
            controlId: normalizedControlId,
            title: data.title,
            category: data.category,
            description: data.description,
            mandatory: data.mandatory ?? true,
            guidance: data.guidance ?? "",
            createdBy: userId
          }
        ],
        { session }
      );

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId: framework.organization.toString(),
          action: "CREATE",
          module: "COMPLIANCE",
          resourceId: control._id.toString(),
          resourceTitle: control.title,
          description: `Compliance control ${control.controlId} created`,
          before: null,
          after: getControlSnapshot(control),
          req
        },
        session
      );

      createdControlId = control._id;
    });

    if (!createdControlId) {
      throw new AppError("Control creation failed", 500);
    }

    return await ComplianceControl.findById(createdControlId);
  } finally {
    await session.endSession();
  }
};


export const getFrameworkControls = async (
  frameworkId: string,
  userId: string
) => {
  const framework = await verifyFrameworkAccess(frameworkId, userId);

  return ComplianceControl.find({
    framework: framework._id
  })
    .populate("createdBy", "name email")
    .sort({ controlId: 1 });
};

export const getComplianceControlById = async (
  controlId: string,
  userId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(controlId)) {throw new AppError("Invalid control ID", 400); }

  const control = await ComplianceControl.findById(controlId);

  if (!control) {throw new AppError("Compliance control not found", 404); }

  const framework = await verifyFrameworkAccess(
  control.framework.toString(),
  userId
);

  return control.populate("createdBy", "name email");
};


interface UpdateControlData {
  title?: string;
  category?: string;
  description?: string;
  mandatory?: boolean;
  guidance?: string;
}


export const updateComplianceControl = async (
  controlId: string,
  data: UpdateControlData,
  userId: string,
  req: Request
) => {
  if (!mongoose.Types.ObjectId.isValid(controlId)) {
    throw new AppError("Invalid control ID", 400);
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const control = await ComplianceControl.findById(controlId)
        .session(session);

      if (!control) {
        throw new AppError("Compliance control not found", 404);
      }

const framework = await verifyFrameworkAccess(
  control.framework.toString(),
  userId
);

      const before = getControlSnapshot(control);

      if (data.title !== undefined) control.title = data.title;
      if (data.category !== undefined) control.category = data.category;
      if (data.description !== undefined) control.description = data.description;
      if (data.mandatory !== undefined) control.mandatory = data.mandatory;
      if (data.guidance !== undefined) control.guidance = data.guidance;

      await control.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
           organizationId: framework.organization.toString(),
          action: "UPDATE",
          module: "COMPLIANCE",
          resourceId: control._id.toString(),
          resourceTitle: control.title,
          description: `Compliance control ${control.controlId} updated`,
          before,
          after: getControlSnapshot(control),
          req
        },
        session
      );
    });

    return await ComplianceControl.findById(controlId)
      .populate("createdBy", "name email");
  } finally {
    await session.endSession();
  }
};



export const deleteComplianceControl = async (
  controlId: string,
  userId: string,
  req: Request
) => {
  if (!mongoose.Types.ObjectId.isValid(controlId)) {
    throw new AppError("Invalid control ID", 400);
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const control = await ComplianceControl.findById(controlId)
        .session(session);

      if (!control) {
        throw new AppError("Compliance control not found", 404);
      }

const framework = await verifyFrameworkAccess(
  control.framework.toString(),
  userId
);

      const before = getControlSnapshot(control);

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId: framework.organization.toString(),
          action: "DELETE",
          module: "COMPLIANCE",
          resourceId: control._id.toString(),
          resourceTitle: control.title,
          description: `Compliance control ${control.controlId} deleted`,
          before,
          after: null,
          req
        },
        session
      );

      await ComplianceControl.deleteOne(
        { _id: control._id },
        { session }
      );
    });

    return true;
  } finally {
    await session.endSession();
  }
};

