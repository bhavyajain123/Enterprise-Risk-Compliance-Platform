
import fs from "fs/promises";
import mongoose from "mongoose";
import type {Request} from "express";
import AuditFinding from "../models/AuditFinding.js";
import Document from "../models/Document.js";
import OrganizationMember from "../models/OrganizationMember.js";
import AppError from "../utils/AppError.js";
import createAuditLog,{appendAuditLogInTransaction} from "../utils/createAuditLog.js";




type DocumentCategory =
  | "policy"
  | "compliance"
  | "audit"
  | "risk"
  | "contract"
  | "other";

interface UploadDocumentInput {
  organizationId: string;
  category?: DocumentCategory;
  description?: string;
}

interface UpdateDocumentInput {
  category?: DocumentCategory;
  description?: string;
}

const writeDocumentAudit = async (
  data: Parameters<typeof createAuditLog>[0]
) => {
  try {
    await createAuditLog(data);
  } catch (error) {
    console.error(
      "Document operation completed, but audit logging failed:",
      error
    );

    throw new AppError(
      "Document operation completed, but its audit record could not be saved. Contact the administrator before retrying.",
      503
    );
  }
};

const verifyMembership = async (
  organizationId: string,
  userId: string,
  session?: mongoose.ClientSession
) => {
  if (
    !mongoose.isValidObjectId(organizationId) ||
    !mongoose.isValidObjectId(userId)
  ) {
    throw new AppError("Invalid ID supplied", 400);
  }

  const membershipQuery = OrganizationMember.findOne({
    organization: organizationId,
    user: userId,
    status: "active"
  });

  if (session) {
    membershipQuery.session(session);
  }

  const membership = await membershipQuery;

  if (!membership) {
    throw new AppError(
      "You are not an active member of this organization",
      403
    );
  }

  return membership;
};

const verifyDocumentManager = async (
  organizationId: string,
  userId: string,
  session?: mongoose.ClientSession
) => {
  const membership = await verifyMembership(
    organizationId,
    userId,
    session
  );

  if (!["owner", "admin", "manager"].includes(membership.role)) {
    throw new AppError(
      "You do not have permission to manage documents",
      403
    );
  }

  return membership;
};

const getDocumentSnapshot = (document: {
  _id: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  originalName: string;
  category: string;
  description?: string;
  status: string;
  size: number;
}) => ({
  documentId: document._id.toString(),
  organizationId: document.organization.toString(),
  originalName: document.originalName,
  category: document.category,
  description: document.description ?? "",
  status: document.status,
  size: document.size
});



export const uploadDocument = async (
  data: UploadDocumentInput,
  file: Express.Multer.File,
  userId: string,
  req: Request
) => {
  if (!file) {
    throw new AppError("Please upload a document", 400);
  }

  const session = await mongoose.startSession();
  const documentId = new mongoose.Types.ObjectId();

  try {
    await session.withTransaction(async () => {
      await verifyDocumentManager(
        data.organizationId,
        userId,
        session
      );

      const document = new Document({
        _id: documentId,
        organization: data.organizationId,
        uploadedBy: userId,
        originalName: file.originalname,
        storedName: file.filename,
        storagePath: file.path,
        mimeType: file.mimetype,
        extension:
          file.originalname.split(".").pop()?.toLowerCase() ?? "",
        size: file.size,
        category: data.category ?? "other",
        description: data.description ?? "",
        status: "uploaded"
      });

      await document.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "CREATE",
          module: "DOCUMENT",
          resourceId: document.id,
          resourceTitle: document.originalName,
          description: "Document uploaded",
          before: null,
          after: getDocumentSnapshot(document),
          req
        },
        session
      );
    });

    const uploadedDocument = await Document.findById(documentId);

    if (!uploadedDocument) {
      throw new AppError("Uploaded document not found", 500);
    }

    return uploadedDocument;

  } catch (error) {
    await fs.unlink(file.path).catch((cleanupError) => {
      if (
        (cleanupError as NodeJS.ErrnoException).code !== "ENOENT"
      ) {
        console.error(
          "Failed to remove uploaded file after transaction failure:",
          cleanupError
        );
      }
    });

    throw error;

  } finally {
    await session.endSession();
  }
};


export const getOrganizationDocuments = async (
  organizationId: string,
  userId: string
) => {
  await verifyMembership(organizationId, userId);

  return Document.find({
    organization: organizationId
  })
    .select("-storagePath -storedName")
    .populate("uploadedBy", "name email")
    .sort({ createdAt: -1 });
};
export const verifyOrganizationDocumentAccess = async (
  organizationId: string,
  userId: string
) => {
  await verifyMembership(organizationId, userId);
};

export const updateDocumentIndexStatus = async (
  documentId: string,
  organizationId: string,
  status: "processing" | "processed" | "failed"
) => {
  const document = await Document.findOneAndUpdate(
    {
      _id: documentId,
      organization: organizationId
    },
    { status },
    { new: true }
  );

  if (!document) {
    throw new AppError("Document not found", 404);
  }

  return document;
};

export const getDocumentById = async (
  documentId: string,
  userId: string
) => {
  if (!mongoose.isValidObjectId(documentId)) {
    throw new AppError("Invalid document ID", 400);
  }

  const document = await Document.findById(documentId)
    .select("-storagePath -storedName")
    .populate("uploadedBy", "name email");

  if (!document) {
    throw new AppError("Document not found", 404);
  }

  await verifyMembership(
    document.organization.toString(),
    userId
  );

  return document;
};

export const updateDocument = async (
  documentId: string,
  data: UpdateDocumentInput,
  userId: string,
  req: Request
) => {
  if (!mongoose.isValidObjectId(documentId)) {
    throw new AppError("Invalid document ID", 400);
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const document = await Document.findById(documentId)
        .session(session);

      if (!document) {
        throw new AppError("Document not found", 404);
      }

      await verifyDocumentManager(
        document.organization.toString(),
        userId,
        session
      );

      const before = getDocumentSnapshot(document);

      document.set(data);
      await document.save({ session });

      const after = getDocumentSnapshot(document);

      await appendAuditLogInTransaction(
        {
          userId,
          action: "UPDATE",
          module: "DOCUMENT",
          resourceId: document.id,
          resourceTitle: document.originalName,
          description: "Document metadata updated",
          before,
          after,
          req
        },
        session
      );
    });

    const updatedDocument = await Document.findById(documentId);

    if (!updatedDocument) {
      throw new AppError("Updated document not found", 404);
    }

    return updatedDocument;

  } finally {
    await session.endSession();
  }
};

export const getDocumentForDownload = async (
  documentId: string,
  userId: string
) => {
  if (!mongoose.isValidObjectId(documentId)) {
    throw new AppError("Invalid document ID", 400);
  }

  const document = await Document.findById(documentId);

  if (!document) {
    throw new AppError("Document not found", 404);
  }

  await verifyMembership(
    document.organization.toString(),
    userId
  );

  try {
    await fs.access(document.storagePath);
  } catch {
    throw new AppError(
      "Document file is missing from storage",
      404
    );
  }

  return document;
};

export const recordDocumentDownload = async (
  documentId: string,
  userId: string,
  req: Request
) => {
  const document = await Document.findById(documentId);

  if (!document) {
    throw new AppError(
      "Document was deleted before download could be audited",
      404
    );
  }

 
  await writeDocumentAudit({
    userId,
    action: "DOWNLOAD",
    module: "DOCUMENT",
    resourceId: document.id,
    resourceTitle: document.originalName,
    description: "Document downloaded",
    before: null,
    after: {
      documentId: document.id,
      organizationId: document.organization.toString(),
      originalName: document.originalName,
      size: document.size
    },
    req
  });

 
  const findings = await AuditFinding.find({
    evidenceDocuments: document._id
  }).select("_id title");

  
  for (const finding of findings) {
    await createAuditLog({
      userId,
      action: "DOWNLOAD",
      module: "AUDIT_FINDING",
      resourceId: finding._id.toString(),
      resourceTitle: finding.title,
      description: `Evidence downloaded: ${document.originalName}`,
      before: null,
      after: {
        eventType: "EVIDENCE_DOWNLOADED",
        documentId: document.id,
        documentName: document.originalName,
        organizationId: document.organization.toString()
      },
      req
    });
  }
};


export const deleteDocument = async (
  documentId: string,
  userId: string,
  req: Request
) => {
  if (!mongoose.isValidObjectId(documentId)) {
    throw new AppError("Invalid document ID", 400);
  }

  const session = await mongoose.startSession();

  let storagePath: string | null = null;

  try {
    await session.withTransaction(async () => {
      const document = await Document.findById(documentId)
        .session(session);

      if (!document) {
        throw new AppError("Document not found", 404);
      }

      const membership = await verifyMembership(
        document.organization.toString(),
        userId,
        session
      );

      const isOwnerOrAdmin = ["owner", "admin"].includes(
        membership.role
      );

      const isUploader =
        document.uploadedBy.toString() === userId;

      if (!isOwnerOrAdmin && !isUploader) {
        throw new AppError(
          "You are not authorized to delete this document",
          403
        );
      }

      const before = getDocumentSnapshot(document);

      storagePath = document.storagePath;

      await document.deleteOne({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "DELETE",
          module: "DOCUMENT",
          resourceId: document.id,
          resourceTitle: document.originalName,
          description: "Document deleted",
          before,
          after: null,
          req
        },
        session
      );
    });

    if (storagePath) {
      try {
        await fs.unlink(storagePath);
      } catch (error) {
        console.error(
          "Document deleted from database, but physical file cleanup failed:",
          error
        );
      }
    }

  } finally {
    await session.endSession();
  }
};

