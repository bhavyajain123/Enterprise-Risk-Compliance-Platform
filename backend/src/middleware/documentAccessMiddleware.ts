
import {Request, Response, NextFunction} from "express";
import mongoose from "mongoose";
import OrganizationMember from "../models/OrganizationMember.js";

export const requireDocumentUploadAccess = async (req: Request,res: Response,next: NextFunction) => {
  try {
    const organizationId = String(req.params.organizationId);
    const userId = res.locals.userId;

    if (!mongoose.isValidObjectId(organizationId)) {
      return res.status(400).json({success: false,message: "Invalid organization ID"});
    }

    const membership = await OrganizationMember.findOne({organization: organizationId,user: userId,status: "active",role: { $in: ["owner", "admin", "manager"] }});

    if (!membership) {return res.status(403).json({success: false,message: "You cannot upload documents to this organization"});}

    next();
  } catch (error){
    next(error);
  }
};
