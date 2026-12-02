
import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import OrganizationMember from "../models/OrganizationMember.js";
import AppError from "../utils/AppError.js";

export const organizationAccess = async(req: Request,res: Response,next: NextFunction) => {
  const organizationId = String(req.params.organizationId);

  if (!mongoose.isValidObjectId(organizationId)) {
    return next(new AppError("Invalid organization ID", 400));
  }

  const organization = await Organization.findOne({_id: organizationId,status: "active"});

  if (!organization) {
    return next(new AppError("Organization not found", 404));
  }

  if (res.locals.userRole === "admin") {
    res.locals.organizationId = organizationId;
    return next();
  }

  const membership = await OrganizationMember.findOne({
    organization: organizationId,
    user: res.locals.userId,
    status: "active"
  });

  if (!membership) {
    return next(new AppError("You do not have access to this organization", 403));
  }

  res.locals.organizationId = organizationId;
  res.locals.organizationRole = membership.role;

  next();
};
