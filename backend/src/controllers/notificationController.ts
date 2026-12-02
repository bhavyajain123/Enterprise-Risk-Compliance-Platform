
import {Request, Response} from "express";
import {getNotifications,getUnreadNotificationCount,markNotificationAsRead,markAllNotificationsAsRead,deleteNotification} from "../services/notificationService.js";

export const getAllNotifications = async (req: Request, res: Response) => {
  try {
    const result = await getNotifications({
      organizationId: String(req.params.organizationId),
      recipientId: res.locals.userId,
      page: req.query.page ? String(req.query.page) : undefined,
      limit: req.query.limit ? String(req.query.limit) : undefined,
      unreadOnly: req.query.unreadOnly === "true"
    });

    return res.status(200).json({success: true,pagination: result.pagination,notifications: result.notifications});
  } catch (error) {
    console.error("Get notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch notifications"
    });
  }
};

export const getUnreadCount = async (req: Request, res: Response) => {
  try {const count = await getUnreadNotificationCount(String(req.params.organizationId),res.locals.userId);

    return res.status(200).json({success: true,unreadCount: count});
  } catch (error) {
    console.error("Unread notification count error:", error);

    return res.status(500).json({success: false,message: "Unable to fetch unread notification count"});
  }
};

export const markAsRead = async (req: Request, res: Response) => {
  try {
    const notification = await markNotificationAsRead(
      String(req.params.id),
      String(req.params.organizationId),
      res.locals.userId
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update notification"
    });
  }
};

export const markAllAsRead = async (req: Request, res: Response) => {
  try {
    const result = await markAllNotificationsAsRead(
      String(req.params.organizationId),
      res.locals.userId
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update notifications"
    });
  }
};

export const removeNotification = async (req: Request, res: Response) => {
  try {
    const notification = await deleteNotification(
      String(req.params.id),
      String(req.params.organizationId),
      res.locals.userId
    );

    if (!notification){
      return res.status(404).json({success: false,message: "Notification not found"});
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully"
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete notification"
    });
  }
};
