import mongoose from "mongoose";
import AuditLog from "../models/AuditLog.js";
import {Request, Response} from "express";
import {verifyAuditIntegrity} from "../services/auditIntegrityService.js";


const escapeRegex =(value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isValidDate = (value: string) => {const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

export const getAllAuditLogs = async (req: Request, res: Response) => {
  try {
    const {search,action,module,userId,startDate,endDate,page = "1",limit = "10"} =req.query;
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100,Math.max(1, Number(limit) || 10));
    const skip = (currentPage - 1) * pageSize;
    const validActions = ["CREATE","UPDATE","DELETE","DOWNLOAD"];
    const validModules = [
  "RISK","COMPLIANCE","AUDIT","AUDIT_FINDING","DOCUMENT","FRAUD","INCIDENT"];

    if (action &&!validActions.includes(String(action).toUpperCase())) {
      return res.status(400).json({success: false,message: "Invalid audit action"});
    }

    if ( module &&
      !validModules.includes(String(module).toUpperCase())
    ) {
      return res.status(400).json({success: false, message: "Invalid audit module"});
    }

    if (userId && !mongoose.isValidObjectId(String(userId))) {
      return res.status(400).json({
           success: false,

        message: "Invalid user ID"
      });
    }

    if (startDate && !isValidDate(String(startDate))) {
      return res.status(400).json({
         success:false,

      message: "Invalid start date"
      });
    }

    if (endDate && !isValidDate(String(endDate))) {
      return res.status(400).json({success: false,
        message: "Invalid end date"
      });
    }

    const filter: Record<string, unknown> ={};

    if (search) {
      const searchRegex ={$regex: escapeRegex(String(search).trim()),$options: "i"};

      filter.$or =[
        { resourceTitle: searchRegex },
        { description: searchRegex }
      ];
    }

    
    if (action) {
      filter.action = String(action).toUpperCase();
    }

    if (module){
        filter.module = String(module).toUpperCase();
    }


    if (userId) {
      filter.user = new mongoose.Types.ObjectId(
        String(userId)
      );
    }

   
    if (startDate || endDate) {
      const dateFilter: {
        $gte?: Date;
        $lte?: Date;
      } = {};

      if (startDate) {
        dateFilter.$gte = new Date(String(startDate));
      }

      if (endDate) {
        const end = new Date(String(endDate));

        
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(endDate))) {
          end.setHours(23, 59, 59, 999);
        }
        dateFilter.$lte = end;
      }

      filter.createdAt = dateFilter;
    }
    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("user", "name email role")
        .sort({ sequence: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),

      AuditLog.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return res.status(200).json({success: true,
      pagination: {
        totalRecords: total,
        currentPage,
        pageSize,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPreviousPage: currentPage > 1
      },
      filters: {
        search: search ?? null,
        action: action ?? null,
        module: module ?? null,
        userId: userId ?? null,
        startDate: startDate ?? null,
        endDate: endDate ?? null
      },
      logs
    });

  } catch (error) {
    console.error("Get audit logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch audit logs"
    });
  }
};


export const getAuditLogById = async (
  req: Request,
  res: Response
) => {
  try {
    const {id} = req.params;

    if (!mongoose.isValidObjectId(id)){
      return res.status(400).json({success: false,message: "Invalid audit log ID"});
    }
    const log = await AuditLog.findById(id)
      .populate("user", "name email role")
      .lean();

    if (!log){
      return res.status(404).json({
        success: false,
        message: "Audit log not found"
      });
    }

    return res.status(200).json({success: true,log});

  } catch (error) {
    console.error("Get audit log details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch audit log"
    });
  }
};


export const verifyAuditLogIntegrity = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await verifyAuditIntegrity();

    return res.status(200).json({
      success: true,
      message: result.valid
        ? "Audit log integrity verified successfully"
        : "Audit log integrity verification failed",
      integrity: result
    });

  } catch (error) {
    console.error("Audit integrity API error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify audit log integrity"
    });
  }
};
