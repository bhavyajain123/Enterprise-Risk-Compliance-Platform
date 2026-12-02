
import express from "express";

import {
  createFinding,
  getAllFindings,
  getFindingById,
  updateFinding,
  deleteFinding,
    attachFindingEvidence,
  detachFindingEvidence,
  getFindingEvidenceHistory
} from "../controllers/auditFindingController.js";

import {protect} from "../middleware/authMiddleware.js";
import {allowRoles} from "../middleware/roleMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {validateParams} from "../middleware/validateParams.js";
import {organizationAccess} from "../middleware/organizationAccessMiddleware.js";

import {
  createFindingSchema,
  updateFindingSchema
} from "../validations/auditFindingValidation.js";

import { idParamsSchema } from "../validations/commonValidation.js";

const router = express.Router();

router.use("/:organizationId/audit-findings", protect, organizationAccess);

router.get("/:organizationId/audit-findings", getAllFindings);
router.get(
  "/:organizationId/audit-findings/:id/history",
  validateParams(idParamsSchema),
  getFindingEvidenceHistory
);

router.get(
  "/:organizationId/audit-findings/:id",
  validateParams(idParamsSchema),
  getFindingById
);

router.post(
  "/:organizationId/audit-findings",
  allowRoles("admin", "manager"),
  validateRequest(createFindingSchema),
  createFinding
);

router.put(
  "/:organizationId/audit-findings/:id",
  allowRoles("admin", "manager"),
  validateParams(idParamsSchema),
  validateRequest(updateFindingSchema),
  updateFinding
);

router.delete(
  "/:organizationId/audit-findings/:id",
  allowRoles("admin"),
  validateParams(idParamsSchema),
  deleteFinding
);
router.post(
  "/:organizationId/audit-findings/:id/evidence/:documentId",
  allowRoles("admin", "manager"),
  validateParams(idParamsSchema),
  attachFindingEvidence
);

router.delete(
  "/:organizationId/audit-findings/:id/evidence/:documentId",
  allowRoles("admin", "manager"),
  validateParams(idParamsSchema),
  detachFindingEvidence
);

export default router;
