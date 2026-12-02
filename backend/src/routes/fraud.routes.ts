
import express, {type Request, type Response, type NextFunction } from "express";
import mongoose from "mongoose";
import {z} from "zod";

import Organization from "../models/Organization.js";
import OrganizationMember from "../models/OrganizationMember.js";

import {protect} from "../middleware/authMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";

import{
  createFraud,
  getAllFrauds,
  getFraud,
  updateFraud,
  deleteFraud
} from "../controllers/fraud.controller.js";

import AppError from "../utils/AppError.js";

const router = express.Router();
const organizationAccess =async(
  req: Request,
  res: Response,
  next: NextFunction
) =>{
  try{
    const organizationId = String(req.params.organizationId);

    if (!mongoose.isValidObjectId(organizationId)) {
      throw new AppError("Invalid organization ID", 400);
    }

    const organization = await Organization.findOne({
      _id: organizationId,
      status: "active"
    });

    if (!organization) {
      throw new AppError("Organization not found or inactive", 404);
    }

    if (res.locals.userRole === "admin") {
      res.locals.organizationRole = "admin";
      return next();
    }

    const member = await OrganizationMember.findOne({
      organization: organizationId,
      user: res.locals.userId,
      status: "active"
    });

    if (!member){
      throw new AppError("You are not an active member of this organization", 403);
    }

    res.locals.organizationRole = member.role;

    return next();
  } catch (error){
    next(error);
  }
};

const allowOrganizationRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = res.locals.organizationRole as string | undefined;

    if (!role || !roles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action"
      });
    }

    next();
  };
};

const createFraudSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10),
  category: z.enum([
    "financial",
    "identity",
    "data-theft",
    "corruption",
    "cyber",
    "other"
  ]),
  severity: z.enum(["low", "medium", "high", "critical"]).optional(),
  evidence: z.array(z.string().trim().min(1)).optional()
});

const updateFraudSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().min(10).optional(),
  category: z.enum(["financial","identity","data-theft","corruption","cyber","other"]).optional(),
  severity: z.enum(["low", "medium", "high", "critical"]).optional(),
  status: z.enum([
    "reported",
    "investigating",
    "resolved",
    "dismissed"
  ]).optional(),
  assignedTo: z.string().nullable().optional(),
  evidence: z.array(z.string().trim().min(1)).optional(),
  resolution: z.string().trim().optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required for update"
);

router.use(protect);

router.post(
  "/:organizationId",
  organizationAccess,
  validateRequest(createFraudSchema),
  createFraud
);

router.get(
  "/:organizationId",
  organizationAccess,
  getAllFrauds
);

router.get(
  "/:organizationId/:fraudId",
  organizationAccess,
  getFraud
);

router.put(
  "/:organizationId/:fraudId",
  organizationAccess,
  allowOrganizationRoles("admin", "owner", "manager"),
  validateRequest(updateFraudSchema),
  updateFraud
);

router.delete(
  "/:organizationId/:fraudId",
  organizationAccess,
  allowOrganizationRoles("admin", "owner"),
  deleteFraud
);

export default router;
