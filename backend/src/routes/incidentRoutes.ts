
import express from "express";

import {
  createIncident,
  getAllIncidents,
  getIncidentById,
  updateIncident,
  assignIncident,
  changeIncidentStatus,
  deleteIncident
} from "../controllers/incidentController.js";

import {protect} from "../middleware/authMiddleware.js";
import {organizationAccess} from "../middleware/organizationAccessMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {validateParams} from "../middleware/validateParams.js";

import {
  createIncidentSchema,
  updateIncidentSchema,
  assignIncidentSchema,
  updateIncidentStatusSchema
} from "../validations/incidentValidation.js";

import {idParamsSchema} from "../validations/commonValidation.js";

import type {Request, Response, NextFunction} from "express";

const router = express.Router();

const allowIncidentRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
  
    if (res.locals.userRole === "admin") {
      return next();
    }

    const organizationRole = res.locals.organizationRole as string | undefined;

    if (!organizationRole || !roles.includes(organizationRole)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action"
      });
    }

    next();
  };
};


router.use("/:organizationId/incidents", protect, organizationAccess);

router.post("/:organizationId/incidents",
  validateRequest(createIncidentSchema),
  createIncident
);

router.get( "/:organizationId/incidents",
  getAllIncidents
);

router.get(
  "/:organizationId/incidents/:id",
  validateParams(idParamsSchema),
  getIncidentById
);


router.put(
  "/:organizationId/incidents/:id",
  allowIncidentRoles("owner", "admin", "manager"),
  validateParams(idParamsSchema),
  validateRequest(updateIncidentSchema),
  updateIncident
);

router.patch(
  "/:organizationId/incidents/:id/assign",
  allowIncidentRoles("owner", "admin", "manager"),
  validateParams(idParamsSchema),
  validateRequest(assignIncidentSchema),
  assignIncident
);


router.patch(
  "/:organizationId/incidents/:id/status",
  allowIncidentRoles("owner", "admin", "manager"),
  validateParams(idParamsSchema),
  validateRequest(updateIncidentStatusSchema),
  changeIncidentStatus
);


router.delete(
  "/:organizationId/incidents/:id",
  allowIncidentRoles("owner", "admin"),
  validateParams(idParamsSchema),
  deleteIncident
);

export default router;
