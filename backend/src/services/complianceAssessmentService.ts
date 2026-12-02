
import mongoose from "mongoose";
import type { Request } from "express";
import Document from "../models/Document.js";
import ComplianceAssessment from "../models/ComplianceAssessment.js";
import ComplianceControl from "../models/ComplianceControl.js";
import ComplianceFramework from "../models/ComplianceFramework.js";
import OrganizationMember from "../models/OrganizationMember.js";
import AppError from "../utils/AppError.js";

import {
  appendAuditLogInTransaction
} from "../utils/createAuditLog.js";

interface CreateAssessmentData {
  controlId: string;
  status: "compliant" | "non-compliant" | "partially-compliant";
  assessmentDate?: Date;
  dueDate?: Date;
  remarks: string;
  recommendations?: string;
}

const verifyControlAccess = async (
  controlId: string,
  userId: string,
  
  session?: mongoose.ClientSession
) => {
  if (
    !mongoose.Types.ObjectId.isValid(controlId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    throw new AppError("Invalid control or user ID", 400);
  }

  let controlQuery = ComplianceControl.findById(controlId);

  if (session) {
    controlQuery = controlQuery.session(session);
  }

  const control = await controlQuery;

  if (!control) {
    throw new AppError("Compliance control not found", 404);
  }

  let frameworkQuery = ComplianceFramework.findById(
    control.framework
  );

  if (session) {
    frameworkQuery = frameworkQuery.session(session);
  }

  const framework = await frameworkQuery;

  if (!framework) {
    throw new AppError("Compliance framework not found", 404);
  }

  let membershipQuery = OrganizationMember.findOne({
    organization: framework.organization,
    user: userId,
    status: "active",
    role: { $in: ["owner", "admin", "manager"] }
  });

  if (session) {
    membershipQuery = membershipQuery.session(session);
  }

  const membership = await membershipQuery;

  if (!membership) {
    throw new AppError(
      "You are not authorized to assess this control",
      403
    );
  }

  return { control, framework };
};


const getAssessmentSnapshot = (
  assessment: {
    controlSnapshot?: {
      controlId: string;
      title: string;
      category: string;
    } | null;
    status: string;
    assessmentDate: Date;
    dueDate?: Date | null;
    remarks: string;
    recommendations?: string;
  }
) => {
  if (!assessment.controlSnapshot) {
    throw new AppError("Assessment control snapshot is missing", 500);
  }

  return {
    controlId: assessment.controlSnapshot.controlId,
    title: assessment.controlSnapshot.title,
    category: assessment.controlSnapshot.category,
    status: assessment.status,
    assessmentDate: assessment.assessmentDate,
    dueDate: assessment.dueDate ?? null,
    remarks: assessment.remarks,
    recommendations: assessment.recommendations ?? ""
  };
};


export const createComplianceAssessment = async (
  data: CreateAssessmentData,
  userId: string,
  req: Request
) => {
  const assessmentDate = data.assessmentDate ?? new Date();

  if (data.dueDate && data.dueDate < assessmentDate) {
    throw new AppError(
      "Due date cannot be earlier than assessment date",
      400
    );
  }

  const session = await mongoose.startSession();

  const assessmentId = new mongoose.Types.ObjectId();

  try {
    await session.withTransaction(async () => {
      const { control, framework } = await verifyControlAccess(
        data.controlId,
        userId,
        session
      );

      const assessment = new ComplianceAssessment({
        _id: assessmentId,
        organization: framework.organization,
        framework: framework._id,
        control: control._id,

        controlSnapshot: {
          controlId: control.controlId,
          title: control.title,
          category: control.category
        },

        status: data.status,
        assessmentDate,
        dueDate: data.dueDate,
        remarks: data.remarks,
        recommendations: data.recommendations ?? "",
        assessedBy: userId
      });

      await assessment.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId: framework.organization.toString(),
          action: "CREATE",
          module: "COMPLIANCE",
          resourceId: assessment._id.toString(),
          
          resourceTitle: `Assessment - ${control.controlId}`,
          description: `Compliance assessment created for control ${control.controlId}`,
          before: null,
          after: getAssessmentSnapshot(assessment),
          req
        },
        session
      );
    });

    const savedAssessment = await ComplianceAssessment.findById(
      assessmentId
    ).populate("assessedBy","name email");

    if (!savedAssessment) {
      throw new AppError(
        "Assessment could not be retrieved after creation",
        500
      );
    }

    return savedAssessment;
  } finally {
    await session.endSession();
  }
};

export const getControlAssessmentHistory = async (
  controlId: string,
  userId: string
) => {
  await verifyControlAccess(controlId, userId);

  return ComplianceAssessment.find({
    control: controlId
  })
    .populate("assessedBy", "name email")
    .populate(
      "evidence.document",
      "originalName category mimeType size description status uploadedBy"
    )
    .populate("evidence.attachedBy", "name email")
    .sort({
      assessmentDate: -1,
      createdAt: -1
    });
};

export const getComplianceAssessmentById = async (
  assessmentId: string,
  userId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
    throw new AppError("Invalid assessment ID", 400);
  }

  const assessment = await ComplianceAssessment.findById(
    assessmentId
  )
    .populate("assessedBy", "name email")
    .populate(
      "evidence.document",
      "originalName category mimeType size description status uploadedBy"
    )
    .populate("evidence.attachedBy", "name email");

  if (!assessment) {
    throw new AppError("Compliance assessment not found", 404);
  }

  await verifyControlAccess(
    assessment.control.toString(),
    userId
  );

  return assessment;
};

export const attachComplianceAssessmentEvidence = async (
  assessmentId: string,
  documentId: string,
  userId: string,
  req: Request
) => {
  if (
    !mongoose.Types.ObjectId.isValid(assessmentId) ||
    !mongoose.Types.ObjectId.isValid(documentId)
  ) {
    throw new AppError("Invalid assessment or document ID", 400);
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const assessment = await ComplianceAssessment.findById(
        assessmentId
      ).session(session);

      if (!assessment) {
        throw new AppError("Compliance assessment not found", 404);
      }

      await verifyControlAccess(
        assessment.control.toString(),
        userId,
        session
      );

      const document = await Document.findOne({
        _id: documentId,
        organization: assessment.organization,
        category: "compliance"
      }).session(session);

      if (!document) {
        throw new AppError(
          "Compliance document not found in this organization",
          404
        );
      }

      const alreadyAttached = assessment.evidence.some(
        (item) => item.document.toString() === documentId
      );

      if (alreadyAttached) {
        throw new AppError(
          "This document is already attached",
          409
        );
      }

      assessment.evidence.push({
        document: document._id,
        attachedBy: new mongoose.Types.ObjectId(userId),
        attachedAt: new Date()
      });

      await assessment.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          organizationId: assessment.organization.toString(),
          action: "UPDATE",
          module: "COMPLIANCE",
          resourceId: assessment._id.toString(),
          resourceTitle: `Assessment - ${assessment.controlSnapshot?.controlId ?? "Unknown Control"}`,
          description: `Evidence document ${document.originalName} attached to compliance assessment`,
          before: {
            evidenceCount: assessment.evidence.length - 1
          },
          after: {
            evidenceCount: assessment.evidence.length,
            documentId: document._id.toString(),
            documentName: document.originalName
          },
          req
        },
        session
      );
    });

    const updatedAssessment = await ComplianceAssessment.findById(
      assessmentId
    )
      .populate("assessedBy", "name email")
      .populate(
        "evidence.document",
        "originalName category mimeType size description status uploadedBy"
      )
      .populate("evidence.attachedBy", "name email");

    if (!updatedAssessment) {
      throw new AppError("Assessment not found after update", 404);
    }

    return updatedAssessment;
  } finally {
    await session.endSession();
  }
};


export const removeComplianceAssessmentEvidence = async (
  assessmentId: string,
  documentId: string,
  userId: string,
  req: Request
) => {
  if (
    !mongoose.Types.ObjectId.isValid(assessmentId) ||
    !mongoose.Types.ObjectId.isValid(documentId)
  ) {
    throw new AppError("Invalid assessment or document ID", 400);
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const assessment = await ComplianceAssessment.findById(
        assessmentId
      ).session(session);

      if (!assessment) {
        throw new AppError("Compliance assessment not found", 404);
      }

      await verifyControlAccess(
        assessment.control.toString(),
        userId,
        session
      );

      const evidenceIndex = assessment.evidence.findIndex(
        (item) => item.document.toString() === documentId
      );

      if (evidenceIndex === -1) {
        throw new AppError(
          "Evidence is not attached to this assessment",
          404
        );
      }

      const document = await Document.findOne({
        _id: documentId,
        organization: assessment.organization
      }).session(session);

      if (!document) {
        throw new AppError("Evidence document not found", 404);
      }

      const previousCount = assessment.evidence.length;

      assessment.evidence.splice(evidenceIndex, 1);

      await assessment.save({ session });

await appendAuditLogInTransaction(
  {
    userId,
    organizationId: assessment.organization.toString(),
    action: "UPDATE",
    module: "COMPLIANCE",
    resourceId: assessment._id.toString(),
    resourceTitle: `Assessment - ${assessment.controlSnapshot?.controlId ?? "Unknown Control"}`,
    description: `Evidence document ${document.originalName} detached from compliance assessment`,
    before: {
      evidenceCount: previousCount,
      documentId: document._id.toString()
    },
    after: {
      evidenceCount: assessment.evidence.length
    },
    req
  },
  session
);
    });

    const updatedAssessment = await ComplianceAssessment.findById(
      assessmentId
    )
      .populate("assessedBy", "name email")
      .populate(
        "evidence.document",
        "originalName category mimeType size description status uploadedBy"
      )
      .populate("evidence.attachedBy", "name email");

    if (!updatedAssessment) {
      throw new AppError("Assessment not found after update", 404);
    }

    return updatedAssessment;
  } finally {
    await session.endSession();
  }
};
