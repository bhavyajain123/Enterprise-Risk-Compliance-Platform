
import express from "express";

import{
  createAudit,
  getAllAudits,
  getAuditById,
  updateAudit,
  deleteAudit
}from "../controllers/auditController.js";

import {protect} from "../middleware/authMiddleware.js";
import {allowRoles} from "../middleware/roleMiddleware.js";
import {organizationAccess} from "../middleware/organizationAccessMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {validateParams} from "../middleware/validateParams.js";

import {createAuditSchema,updateAuditSchema} from "../validations/auditValidation.js";
import {idParamsSchema} from "../validations/commonValidation.js";

const router = express.Router();
router.use("/:organizationId/audits", protect, organizationAccess);
router.get("/:organizationId/audits", getAllAudits);
router.get("/:organizationId/audits/:id",
  validateParams(idParamsSchema),
  getAuditById
);
router.post("/:organizationId/audits",
  allowRoles("admin", "manager"),
  validateRequest(createAuditSchema),
  createAudit
);

router.put(
  "/:organizationId/audits/:id",
  allowRoles("admin", "manager"),
  validateParams(idParamsSchema),
  validateRequest(updateAuditSchema),
  updateAudit
);

router.delete(
  "/:organizationId/audits/:id",
  allowRoles("admin"),
  validateParams(idParamsSchema),
  deleteAudit
);

export default router;
