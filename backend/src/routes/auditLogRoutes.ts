import express from "express";

import {
  getAllAuditLogs,
  getAuditLogById,
  verifyAuditLogIntegrity
} from "../controllers/auditLogController.js";

import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { validateParams } from "../middleware/validateParams.js";
import { idParamsSchema } from "../validations/commonValidation.js";

const router = express.Router();
router.use(protect, allowRoles("admin"));
router.get("/", getAllAuditLogs);
router.get("/integrity", verifyAuditLogIntegrity);
router.get(
  "/:id",
  validateParams(idParamsSchema),
  getAuditLogById
);

export default router;