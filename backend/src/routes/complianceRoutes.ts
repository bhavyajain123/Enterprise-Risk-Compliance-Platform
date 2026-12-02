
import express from "express";
import {
  createCompliance,
  getAllCompliance,
  getComplianceById,
  updateCompliance,
  deleteCompliance
} from "../controllers/complianceController.js";

import {protect} from "../middleware/authMiddleware.js";

import {organizationAccess} from "../middleware/organizationAccessMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {validateParams} from "../middleware/validateParams.js";

import {
  createComplianceSchema,
  updateComplianceSchema
} from "../validations/complianceValidation.js";

import {idParamsSchema} from "../validations/commonValidation.js";
import {
  allowOrganizationRoles
} from "../middleware/organizationRoleMiddleware.js";


const router =express.Router();

router.use("/:organizationId/compliance", protect, organizationAccess);

router.get("/:organizationId/compliance", getAllCompliance);
router.get(
  "/:organizationId/compliance/:id",
  validateParams(idParamsSchema),
  getComplianceById
);

router.post(
  "/:organizationId/compliance",
  allowOrganizationRoles("owner", "admin", "manager"),
  validateRequest(createComplianceSchema),
  createCompliance
);

router.put(
  "/:organizationId/compliance/:id",
  allowOrganizationRoles("owner", "admin", "manager"),
  validateParams(idParamsSchema),
  validateRequest(updateComplianceSchema),
  updateCompliance
);

router.delete(
  "/:organizationId/compliance/:id",
  allowOrganizationRoles("owner", "admin"),
  validateParams(idParamsSchema),
  deleteCompliance
);

export default router;
