
import {Request, Response, NextFunction} from "express";
import fs from "fs/promises";
import path from "path";

import {
  uploadDocument as uploadDocumentService,
  getOrganizationDocuments as getDocumentsService,
  getDocumentById as getDocumentByIdService,
  updateDocument as updateDocumentService,
  getDocumentForDownload as getDownloadService,
  deleteDocument as deleteDocumentService,
  recordDocumentDownload
} from "../services/documentService.js";

import { uploadDocumentSchema } from "../validations/documentValidation.js";
import {
  indexDocumentWithPython,
  queryKnowledgeBaseWithPython,
  deleteIndexedDocumentWithPython
} from "../services/pythonAIService.js";

import {
  verifyOrganizationDocumentAccess,
  updateDocumentIndexStatus
} from "../services/documentService.js";

export const uploadDocument = async(req: Request,res: Response, next: NextFunction) =>{ let serviceStarted = false;

  try {
    const parsed = uploadDocumentSchema.safeParse({
      ...req.body,
      organizationId: String(req.params.organizationId)
    });

    if (!parsed.success){
      return res.status(400).json({success: false,message: "Validation failed",errors: parsed.error.issues});
    }

    if (!req.file){
      return res.status(400).json({success: false,message: "Document file is required"});
    }

    serviceStarted = true;
    const document = await uploadDocumentService(parsed.data, req.file,res.locals.userId,req);
    await updateDocumentIndexStatus(
  document.id,
  String(document.organization),
  "processing"
);

let indexingStatus: "processed" | "failed" = "processed";

try {
  await indexDocumentWithPython(
    document.storagePath,
    document.originalName,
    String(document.organization),
    document.id
  );

  await updateDocumentIndexStatus(
    document.id,
    String(document.organization),
    "processed"
  );
} catch (error) {
  indexingStatus = "failed";

  await updateDocumentIndexStatus(
    document.id,
    String(document.organization),
    "failed"
  );

  console.error("Document indexing failed:", error);
}

return res.status(201).json({
  success: true,
  message: "Document uploaded successfully",
  document: {
    id: document.id,
    organization: document.organization,
    originalName: document.originalName,
    category: document.category,
    description: document.description,
    size: document.size,
status: indexingStatus,
indexingStatus
  }
});

  } catch (error) {
    next(error);
  } finally {
   
    if (req.file && !serviceStarted){
      await fs.unlink(req.file.path).catch((error) => {
        if (error.code !== "ENOENT"){
          console.error("Failed to remove temporary document:",
            error
          );
        }
      });
    }
  }
};


export const getOrganizationDocuments = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const documents = await getDocumentsService(
      String(req.params.organizationId),
      res.locals.userId
    );

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents
    });
  } catch (error) {
    next(error);
  }
};

export const getDocumentById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const document = await getDocumentByIdService(
      String(req.params.documentId),
      res.locals.userId
    );

    return res.status(200).json({
      success: true,
      document
    });
  } catch (error) {
    next(error);
  }
};

export const updateDocument = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const document = await updateDocumentService(
      String(req.params.documentId),
      req.body,
      res.locals.userId,
      req
    );

    return res.status(200).json({
      success: true,
      message: "Document updated successfully",
      document: {
        id: document.id,
        originalName: document.originalName,
        category: document.category,
        description: document.description,
        status: document.status
      }
    });
  } catch (error) {
    next(error);
  }
};

export const downloadDocument = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const document = await getDownloadService(
      String(req.params.documentId),
      res.locals.userId
    );

    const safeName = path.basename(document.originalName)
      .replace(/[\r\n]/g, "_");

    return res.download(
      document.storagePath,
      safeName,
      async (error) => {
        if (error) {
          if (!res.headersSent) {
            next(error);
          } else {
            console.error("Document download interrupted:", error);
          }
          return;
        }

        try {
          await recordDocumentDownload(
            document.id,
            res.locals.userId,
            req
          );
        } catch (auditError) {
          console.error(
            "Document downloaded, but audit logging failed:",
            auditError
          );
        }
      }
    );
  } catch (error) {
    next(error);
  }
};

export const deleteDocument = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const document = await getDocumentByIdService(
      String(req.params.documentId),
      res.locals.userId
    );

    await deleteIndexedDocumentWithPython(
      String(document.organization),
      document.id
    );

    await deleteDocumentService(
      document.id,
      res.locals.userId,
      req
    );

    return res.status(200).json({
      success: true,
      message: "Document and indexed content deleted successfully"
    });
  } catch (error) {
    next(error);
  }
};


export const queryKnowledgeBase = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const organizationId = String(req.params.organizationId);

    await verifyOrganizationDocumentAccess(
      organizationId,
      res.locals.userId
    );

    const question = String(req.body.question ?? "").trim();

    if (question.length < 3 || question.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Question must contain between 3 and 10000 characters"
      });
    }

    const result = await queryKnowledgeBaseWithPython(
      organizationId,
      question,
      5
    );

    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};