import express from "express";

import {
  addOrganizationMember,
  getOrganizationMembers,
  getOrganizationMemberById,
  updateOrganizationMember,
  removeOrganizationMember
} from "../controllers/userController.js";

import { protect } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { validateParams } from "../middleware/validateParams.js";

import {
  addOrganizationMemberSchema,
  updateOrganizationMemberSchema
} from "../validations/userValidation.js";

import {
  organizationIdParamsSchema,
  organizationMemberParamsSchema
} from "../validations/commonValidation.js";

const router = express.Router();

router.use(protect);

router.post(
  "/members",
  validateRequest(addOrganizationMemberSchema),
  addOrganizationMember
);

router.get(
  "/organizations/:organizationId/members",
  validateParams(organizationIdParamsSchema),
  getOrganizationMembers
);

router.get(
  "/organizations/:organizationId/members/:memberId",
  validateParams(organizationMemberParamsSchema),
  getOrganizationMemberById
);

router.put(
  "/organizations/:organizationId/members/:memberId",
  validateParams(organizationMemberParamsSchema),
  validateRequest(updateOrganizationMemberSchema),
  updateOrganizationMember
);

router.delete(
  "/organizations/:organizationId/members/:memberId",
  validateParams(organizationMemberParamsSchema),
  removeOrganizationMember
);

export default router;