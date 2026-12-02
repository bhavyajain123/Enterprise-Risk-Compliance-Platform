
import {Request, Response} from "express";
import AuditLog from "../models/AuditLog.js";
import mongoose from "mongoose";
import {checkAuditExists,createFindingRecord, getFindingRecords,
    getFindingRecordById,

   updateFindingRecord,

  deleteFindingRecord,

    attachEvidenceDocument,
  detachEvidenceDocument,
} from "../services/auditFindingService.js";

export const createFinding = async (req: Request, res: Response) => {
  try {
    const {audit,title,description,
severity,
    evidence,
      correctiveAction,
    assignedTo,
      dueDate
    } =req.body;

    if (!audit||!title ||!description ||!severity ||!correctiveAction || !assignedTo || !dueDate) {
      return res.status(400).json({success: false,message: "Please fill all required fields"});
    }

    const organizationId = String(req.params.organizationId);
    const auditExists = await checkAuditExists(String(audit),organizationId);

    if (!auditExists) {
      return res.status(404).json({success: false,  message: "Audit not found in this organization"
      });
    }

    const finding = await createFindingRecord(
      {
        audit,title,
        description,

          severity, evidence,

        correctiveAction,
      assignedTo,
        dueDate,
        createdBy: res.locals.userId
      },req
    );

    return res.status(201).json({success: true,
        message: "Audit finding created successfully",
      finding

    });
  } catch (error){
    console.error("Create finding error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create audit finding"
    });
  }
};

export const getAllFindings = async (req: Request, res: Response) => {
  try {
    const result = await getFindingRecords ({

      organizationId: String(req.params.organizationId),
    search: req.query.search ? String(req.query.search) : undefined,
  severity: req.query.severity ? String(req.query.severity) : undefined,
       status: req.query.status ? String(req.query.status) : undefined,

        
      audit: req.query.audit ? String(req.query.audit) : undefined,
      page: req.query.page ? String(req.query.page) : undefined,
      limit: req.query.limit ? String(req.query.limit) : undefined
    });

    return res.status(200).json({success: true, pagination: result.pagination,
      findings: result.findings
    });
  } catch (error) {
    console.error("Get findings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch audit findings"
    });
  }
};

export const getFindingById = async (req: Request, res: Response) => {
  try {
    const finding = await getFindingRecordById(
      String(req.params.id),
      String(req.params.organizationId)
    );

    if (!finding) {
      return res.status(404).json({
        success: false,
        message: "Audit finding not found"
      });
    }

    return res.status(200).json({
      success: true,
      finding
    });
  } catch (error) {
    console.error("Get finding error:", error);
    return res.status(400).json({success: false,message: "Invalid finding ID"});
  }
};

export const updateFinding = async (req: Request, res: Response) => {
  try {const organizationId = String(req.params.organizationId);
    const existingFinding = await getFindingRecordById(String(req.params.id),organizationId);

    if (!existingFinding) {
      return res.status(404).json({
        success: false,
        message: "Audit finding not found"
      });
    }

    if (req.body.audit !== undefined) {
      const auditExists = await checkAuditExists(
        String(req.body.audit),
        organizationId
      );

      if (!auditExists) {
        return res.status(404).json({
          success: false,
          message: "Audit not found in this organization"
        });
      }
    }

    const finding = await updateFindingRecord(String(req.params.id),
      req.body,
      res.locals.userId,
      organizationId,
      req
    );

    if (!finding) {
      return res.status(404).json({
        success: false,
        message: "Audit finding not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Audit finding updated successfully",
      finding
    });
  } catch (error){
    console.error("Update finding error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to update audit finding"
    });
  }
};

export const deleteFinding = async (req: Request, res: Response) => {
  try {
    const finding = await deleteFindingRecord(
      String(req.params.id),
      res.locals.userId,
      String(req.params.organizationId),
      req
    );
    if (!finding){return res.status(404).json({success: false,message: "Audit finding not found"});}

    return res.status(200).json({
      success: true,
      message: "Audit finding deleted successfully"
    });
  } catch (error) {
    console.error("Delete finding error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to delete audit finding"
    });
  }
};
export const attachFindingEvidence = async (
  req: Request,
  res: Response
) => {
  try {  const finding = await attachEvidenceDocument(
      String(req.params.id),
      String(req.params.documentId),
      res.locals.userId,
      String(req.params.organizationId),
      req
    );

    return res.status(200).json({success: true,  message: "Evidence attached successfully",
      finding,
    });
  } catch (error) {
    console.error("Attach evidence error:", error);

    return res.status(400).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to attach evidence",
    });
  }
};

export const detachFindingEvidence = async (
  req: Request,
  res: Response
) => {
  try {
    const finding = await detachEvidenceDocument(
      String(req.params.id),
      String(req.params.documentId),
      res.locals.userId,
      String(req.params.organizationId),
      req
    );

    return res.status(200).json({
      success: true,
      message: "Evidence detached successfully",
      finding,
    });
  } catch (error) {
    console.error("Detach evidence error:", error);

    return res.status(400).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to detach evidence",
    });
  }
};

export const getFindingEvidenceHistory = async (
  req: Request,
  res: Response
) => {
  try {
    const id = String(req.params.id);
    const organizationId = String(req.params.organizationId);

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid finding ID"
      });
    }

   
    const finding = await getFindingRecordById(
      id,
      organizationId
    );

    if (!finding) {
      return res.status(404).json({
        success: false,
        message: "Audit finding not found"
      });
    }

    const history = await AuditLog.find({
      module: "AUDIT_FINDING",
      resourceId: new mongoose.Types.ObjectId(id),
      $or: [
        {
          "changes.after.eventType": {
            $in: ["EVIDENCE_ATTACHED", "EVIDENCE_DETACHED", "EVIDENCE_DOWNLOADED" ]
                
          }
        },
      
        { description: /^Attached evidence document/i },
        { description: /^Detached evidence document/i },
        { description: /^Evidence document downloaded:/i }
      ]
    })
      .populate("user", "name email role")
      .sort({ sequence: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      finding: {
        _id: finding._id,
        title: finding.title
      },
      count: history.length,
      history
    });

  } catch (error) {
    console.error("Get finding evidence history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch evidence history"
    });
  }
};