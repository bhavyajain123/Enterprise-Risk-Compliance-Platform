
import express from "express";

import {getAllNotifications,getUnreadCount, markAsRead,markAllAsRead,removeNotification} from "../controllers/notificationController.js";

import {protect} from "../middleware/authMiddleware.js";
import {organizationAccess} from "../middleware/organizationAccessMiddleware.js";
import {validateParams} from "../middleware/validateParams.js";
import {idParamsSchema} from "../validations/commonValidation.js";

const router = express.Router();
router.use("/:organizationId/notifications",protect,organizationAccess);
router.get("/:organizationId/notifications", getAllNotifications);
router.get("/:organizationId/notifications/unread-count",getUnreadCount);

router.patch("/:organizationId/notifications/read-all",markAllAsRead);

router.patch("/:organizationId/notifications/:id/read",
  validateParams(idParamsSchema),
  markAsRead
);

router.delete("/:organizationId/notifications/:id",
  validateParams(idParamsSchema),
  removeNotification
);

export default router;
