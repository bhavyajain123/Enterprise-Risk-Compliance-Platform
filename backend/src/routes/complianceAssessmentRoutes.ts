
import {Router} from "express";

import {protect} from "../middleware/authMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {validateParams} from "../middleware/validateParams.js";

import {createComplianceAssessmentSchema} from "../validations/complianceAssessmentValidation.js";

import{
  createAssessment,
  getAssessmentHistory,
  getAssessmentById,
  attachAssessmentEvidence,
  removeAssessmentEvidence
}from "../controllers/complianceAssessmentController.js";

import{idParamsSchema,controlIdParamsSchema} from "../validations/commonValidation.js";

const router = Router();
router.use(protect);
router.post("/",
  validateRequest(createComplianceAssessmentSchema),
  createAssessment
);

router.get(
  "/controls/:controlId/history",
  validateParams(controlIdParamsSchema),
  getAssessmentHistory
);

router.post(
  "/:id/evidence",
  validateParams(idParamsSchema),
  attachAssessmentEvidence
);

router.delete(
  "/:id/evidence/:documentId",
  validateParams(idParamsSchema),
  removeAssessmentEvidence
);

router.get(
  "/:id",
  validateParams(idParamsSchema),
  getAssessmentById
);

export default router;
