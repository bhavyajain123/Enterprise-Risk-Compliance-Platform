
import Notification from "../models/Notification.js";
import OrganizationMember from "../models/OrganizationMember.js";

type CreateNotificationData ={
  organizationId: string;
  recipientId: string;
  type: "RISK" | "COMPLIANCE" | "AUDIT" | "AUDIT_FINDING" | "DOCUMENT" | "INCIDENT" | "SYSTEM";
  title: string;
  message: string;
  link?: string;
};

type NotificationFilters ={organizationId: string;recipientId: string;page?: string;limit?: string;unreadOnly?: boolean;};

export const createNotification = async (
  data: CreateNotificationData
) => {
  return Notification.create({
    organization: data.organizationId,
    recipient: data.recipientId,
    type: data.type,
    title: data.title,
    message: data.message,
    link: data.link || ""
  });
};

export const getNotifications = async (
  filters: NotificationFilters
) => {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));

  const query: Record<string, unknown> = {
    organization: filters.organizationId,
    recipient: filters.recipientId
  };

  if (filters.unreadOnly) {query.isRead = false;}

  const [notifications, totalRecords] =await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),

    Notification.countDocuments(query)
  ]);

  const totalPages = Math.ceil(totalRecords / limit);

  return {
    notifications,
    pagination: {
      totalRecords,
      currentPage: page,
      pageSize: limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    }
  };
};

export const getUnreadNotificationCount = async (
  organizationId: string,
  recipientId: string
) => {
  return Notification.countDocuments({
    organization: organizationId,
    recipient: recipientId,
    isRead: false
  });
};

export const markNotificationAsRead = async (
  id: string,
  organizationId: string,
  recipientId: string
) => {
  return Notification.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      recipient: recipientId
    },
    {
      isRead: true,
      readAt: new Date()
    },
    { new: true, runValidators: true }
  );
};

export const markAllNotificationsAsRead = async (
  organizationId: string,
  recipientId: string
) => {
  return Notification.updateMany(
    {
      organization: organizationId,
      recipient: recipientId,
      isRead: false
    },
    {
      isRead: true,
      readAt: new Date()
    }
  );
};

export const deleteNotification = async (
  id: string,
  organizationId: string,
  recipientId: string
) => {
  return Notification.findOneAndDelete({
    _id: id,
    organization: organizationId,
    recipient: recipientId
  });
};
export const notifyOrganizationAdmins = async (
  organizationId: string,
data: {
  type:
    | "RISK"
    | "COMPLIANCE"
    | "AUDIT"
    | "AUDIT_FINDING"
    | "DOCUMENT"
    | "INCIDENT"
    | "SYSTEM";
  title: string;
  message: string;
  link?: string;
}
) => {
  const admins = await OrganizationMember.find({
    organization: organizationId,
    role: { $in: ["owner", "admin"] },
    status: "active"
  }).select("user");
  console.log("Organization ID:", organizationId);
console.log("Organization admins found:", admins.length);

  const recipients = [
    ...new Set(admins.map((member) => member.user.toString()))
  ];
console.log("Notification recipients:", recipients);

  await Promise.all(
    recipients.map((recipientId) =>
      createNotification({
        organizationId,
        recipientId,
        ...data
      })
    )
  );
};