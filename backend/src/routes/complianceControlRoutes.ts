import express from "express";

import { protect } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { validateParams } from "../middleware/validateParams.js";

import {
  createComplianceControlSchema,
  updateComplianceControlSchema
} from "../validations/complianceControlValidation.js";

import {
  createComplianceControl,
  getAllFrameworkControls,
  getComplianceControl,
  updateComplianceControl,
  deleteComplianceControl
} from "../controllers/complianceControlController.js";

import {
  idParamsSchema,
  frameworkIdParamsSchema
} from "../validations/commonValidation.js";

const router = express.Router();

router.use(protect);

router.post(
  "/",
  validateRequest(createComplianceControlSchema),
  createComplianceControl
);

router.get(
  "/frameworks/:frameworkId",
  validateParams(frameworkIdParamsSchema),
  getAllFrameworkControls
);

router.get(
  "/:id",
  validateParams(idParamsSchema),
  getComplianceControl
);

router.put(
  "/:id",
  validateParams(idParamsSchema),
  validateRequest(updateComplianceControlSchema),
  updateComplianceControl
);

router.delete(
  "/:id",
  validateParams(idParamsSchema),
  deleteComplianceControl
);

export default router;