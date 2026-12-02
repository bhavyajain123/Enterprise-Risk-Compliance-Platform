
import express from "express";
import{
  createRisk,
  getAllRisks,
  getRiskById,
  updateRisk,
  deleteRisk,
  getRiskAssessment
} from "../controllers/riskController.js";

import {protect} from "../middleware/authMiddleware.js";
import {allowRoles} from "../middleware/roleMiddleware.js";
import { organizationAccess} from "../middleware/organizationAccessMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {validateParams} from "../middleware/validateParams.js";

import {
  createRiskSchema,
  updateRiskSchema
} from "../validations/riskValidation.js";

import {idParamsSchema} from "../validations/commonValidation.js";
import {
  allowOrganizationRoles
} from "../middleware/organizationRoleMiddleware.js";

const router = express.Router();

router.use("/:organizationId/risks", protect, organizationAccess);
router.get("/:organizationId/risks", getAllRisks);
router.get(
  "/:organizationId/risks/assessment/summary",
  getRiskAssessment
);

router.get(
  "/:organizationId/risks/:id",
  validateParams(idParamsSchema),
  getRiskById
);

router.post(
  "/:organizationId/risks",
  allowOrganizationRoles("owner", "admin", "manager"),
  validateRequest(createRiskSchema),
  createRisk
);

router.put(
  "/:organizationId/risks/:id",
  allowOrganizationRoles("owner", "admin", "manager"),
  validateParams(idParamsSchema),
  validateRequest(updateRiskSchema),
  updateRisk
);

router.delete(
  "/:organizationId/risks/:id",
  allowOrganizationRoles("owner", "admin"),
  validateParams(idParamsSchema),
  deleteRisk
);

export default router;
