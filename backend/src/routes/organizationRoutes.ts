import express from "express";

import {
  createOrganization,
  getAllOrganizations,
  getOrganizationById,
  updateOrganization,
  getOrganizationSettings,
  updateOrganizationSettings
} from "../controllers/organizationController.js";

import {protect} from "../middleware/authMiddleware.js";
import {allowRoles} from "../middleware/roleMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {validateParams} from "../middleware/validateParams.js";

import {createOrganizationSchema,updateOrganizationSchema
} from "../validations/organizationValidation.js";

import {idParamsSchema} from "../validations/commonValidation.js";

const router = express.Router();

router.use(protect, allowRoles("admin"));

router.post("/",
  validateRequest(createOrganizationSchema),
  createOrganization
);

router.get("/", getAllOrganizations);

router.get(
  "/:id",
  validateParams(idParamsSchema),
  getOrganizationById
);

router.put(
  "/:id",
  validateParams(idParamsSchema),
  validateRequest(updateOrganizationSchema),
  updateOrganization
);
router.get(
  "/:id/settings",
  validateParams(idParamsSchema),
  getOrganizationSettings
);

router.patch(
  "/:id/settings",
  validateParams(idParamsSchema),
  updateOrganizationSettings
);

export default router;