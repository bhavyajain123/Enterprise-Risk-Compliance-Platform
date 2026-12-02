import type {Request, Response} from "express";

import {createAuditRecord, getAuditRecords,getAuditRecordById,updateAuditRecord,deleteAuditRecord} from "../services/auditService.js";

export const createAudit = async (req: Request, res: Response) => {
  try {const {title,framework,scope,auditor,startDate,endDate,findings } = req.body;

    if (!title || !framework || !scope || !auditor || !startDate || !endDate) {
      return res.status(400).json({success: false,message: "please fill all required fields"});
    }

    if (new Date(endDate) < new Date(startDate)) {
      return res.status(400).json({


        success: false,
        
        message: "end date cannot be before start date"
      });
    }

    const audit = await createAuditRecord({title,framework,scope,auditor,startDate,

      endDate,
  findings,
      createdBy: res.locals.userId,
      organizationId: String(req.params.organizationId)
    }, req);
    

    return res.status(201).json({success: true,message: "audit created successfully",audit});
  } 
  catch(error){
    console.error("Create audit error:", error);

    return res.status(500).json({
      success:false,
      message: "unable to create the audit"
    });
  }
};

export const getAllAudits = async (req: Request, res: Response) => {
  try {
const result = await getAuditRecords({

  search: req.query.search ? String(req.query.search) : undefined,
    framework:req.query.framework ? String(req.query.framework) : undefined,
status: req.query.status ? String(req.query.status) : undefined,
     page:req.query.page ? String(req.query.page) : undefined,
  limit: req.query.limit ? String(req.query.limit) : undefined
}, String(req.params.organizationId));

    return res.status(200).json({success: true,pagination: result.pagination,
      audits: result.audits
    });
  } catch (error) {console.error("Get audits error:", error);

    return res.status(500).json({ success: false,
      message: "Unable to fetch audits"
    });
  }
};

export const getAuditById = async (req: Request, res: Response) => {
  try{ const audit = await getAuditRecordById( String(req.params.id),
  String(req.params.organizationId)
);

    if (!audit) {return res.status(404).json({success: false,message: "audit not found"});
    }

    return res.status(200).json({success: true,audit
    });
  } catch (error) {
    console.error("Get audit error:", error);

    return res.status(400).json({
      success: false,
      message: "invalid audit id"
    });
  }
};

export const updateAudit = async (req: Request, res: Response) => {
  try {
   const existingAudit = await getAuditRecordById(
  String(req.params.id),
  String(req.params.organizationId)
);

    if (!existingAudit) {return res.status(404).json({ success: false,
        message:"audit not found"
      });
    }

    const updates = req.body;
    const updatedStartDate =updates.startDate !== undefined ? new Date(updates.startDate): existingAudit.startDate;

    const updatedEndDate = updates.endDate !== undefined
        ? new Date(updates.endDate)
        : existingAudit.endDate;

    if (updatedEndDate < updatedStartDate) {
      return res.status(400).json({
        success: false,
        message: "End date cannot be before start date"
      });
    }

const audit = await updateAuditRecord(String(req.params.id),updates, res.locals.userId,
  String(req.params.organizationId),
  req
);
    if (!audit){
      return res.status(404).json({success: false,message: "Audit not found"});
    }

    return res.status(200).json({success: true,   message: "Audit updated successfully",
        audit
    });
  } catch (error) {
    console.error("Update audit error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to update audit"
    });
  }
};

export const deleteAudit = async (req: Request, res: Response) => {
  try {
const audit = await deleteAuditRecord(
  String(req.params.id),
  res.locals.userId,
  String(req.params.organizationId),
  req
);

    if (!audit) {
      return res.status(404).json({
        success: false,
        message: "Audit not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Audit deleted successfully"
    });
  } catch (error) {
    console.error("Delete audit error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to delete audit"
    });
  }
};
