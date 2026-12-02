
import mongoose from "mongoose";
import type { Request } from "express";

import Incident from "../models/Incident.js";
import OrganizationMember from "../models/OrganizationMember.js";
import AppError from "../utils/AppError.js";
import { appendAuditLogInTransaction } from "../utils/createAuditLog.js";
import {
  createNotification,
  notifyOrganizationAdmins
} from "./notificationService.js";
import redis from "../config/redis.js";

type IncidentSeverity = "low" | "medium" | "high" | "critical";
type IncidentPriority = "low" | "medium" | "high" | "urgent";
type IncidentStatus = "open" | "investigating" | "resolved" | "closed";

interface CreateIncidentData {
  title: string;
  description: string;
  category: string;
  severity?: IncidentSeverity;
  priority?: IncidentPriority;
  createdBy: string;
  organizationId: string;
}

interface UpdateIncidentData {
  title?: string;
  description?: string;
  category?: string;
  severity?: IncidentSeverity;
  priority?: IncidentPriority;
  resolutionNotes?: string;
}

interface IncidentQuery {
  search?: unknown;
  category?: unknown;
  severity?: unknown;
  priority?: unknown;
  status?: unknown;
  assignedTo?: unknown;
  page?: unknown;
  limit?: unknown;
}

const invalidateIncidentCache = async (organizationId: string) => {
  try {
    await redis.del(`dashboard:summary:${organizationId}`);
  } catch (error) {
    console.error("Incident dashboard cache invalidation failed:", error);
  }
};

const sendIncidentNotification = async (
  organizationId: string,
  recipientId: string,
  title: string,
  message: string,
  link: string
) => {
  try {
    await createNotification({
      organizationId,
      recipientId,
      type: "INCIDENT",
      title,
      message,
      link
    });
  } catch (error) {
    console.error("Incident notification failed:", error);
  }
};

// CREATE INCIDENT
export const createIncidentRecord = async (
  data: CreateIncidentData,
  req: Request
) => {
  const session = await mongoose.startSession();
  let createdIncidentId: mongoose.Types.ObjectId | null = null;

  try {
    await session.withTransaction(async () => {
      const [incident] = await Incident.create(
        [
          {
            title: data.title,
            description: data.description,
            category: data.category,
            severity: data.severity || "medium",
            priority: data.priority || "medium",
            createdBy: data.createdBy,
            organization: data.organizationId
          }
        ],
        { session }
      );

      await appendAuditLogInTransaction(
        {
          userId: data.createdBy,
          action: "CREATE",
          module: "INCIDENT",
          resourceId: incident._id.toString(),
          resourceTitle: incident.title,
          description: `Created incident: ${incident.title}`,
          before: null,
          after: incident.toObject() as Record<string, unknown>,
          req
        },
        session
      );

      createdIncidentId = incident._id;
    });

    if (!createdIncidentId) {
      throw new AppError("Incident creation failed", 500);
    }

    const createdIncident = await Incident.findOne({
      _id: createdIncidentId,
      organization: data.organizationId
    })
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

    if (!createdIncident) {
      throw new AppError("Created incident could not be retrieved", 500);
    }

    try {
      await notifyOrganizationAdmins(data.organizationId, {
        type: "INCIDENT",
        title: "New Incident Created",
        message: `A new incident "${createdIncident.title}" has been reported.`,
        link: `/incidents/${createdIncident._id}`
      });
    } catch (error) {
      console.error("Incident admin notification failed:", error);
    }

    await invalidateIncidentCache(data.organizationId);

    return createdIncident;
  } finally {
    await session.endSession();
  }
};

// GET ALL INCIDENTS
export const getIncidentRecords = async (
  query: IncidentQuery,
  organizationId: string
) => {
  const {
    search,
    category,
    severity,
    priority,
    status,
    assignedTo,
    page = "1",
    limit = "10"
  } = query;

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (currentPage - 1) * pageSize;

  const filter: Record<string, unknown> = {
    organization: organizationId
  };

  if (search) {
    const searchText = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    filter.$or = [
      { title: { $regex: searchText, $options: "i" } },
      { description: { $regex: searchText, $options: "i" } }
    ];
  }

  if (category) filter.category = String(category);
  if (severity) filter.severity = String(severity);
  if (priority) filter.priority = String(priority);
  if (status) filter.status = String(status);

  if (assignedTo) {
    if (!mongoose.isValidObjectId(String(assignedTo))) {
      throw new AppError("Invalid assigned user ID", 400);
    }

    filter.assignedTo = String(assignedTo);
  }

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize),

    Incident.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return {
    incidents,
    pagination: {
      totalRecords: total,
      currentPage,
      pageSize,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1
    }
  };
};

// GET INCIDENT BY ID
export const getIncidentRecordById = async (
  id: string,
  organizationId: string
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid incident ID", 400);
  }

  const incident = await Incident.findOne({
    _id: id,
    organization: organizationId
  })
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email");

  if (!incident) {
    throw new AppError("Incident not found", 404);
  }

  return incident;
};

// UPDATE INCIDENT
export const updateIncidentRecord = async (
  id: string,
  data: UpdateIncidentData,
  userId: string,
  organizationId: string,
  req: Request
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid incident ID", 400);
  }

  const session = await mongoose.startSession();
  let beforeSnapshot: Record<string, unknown> | null = null;

  try {
    await session.withTransaction(async () => {
      const incident = await Incident.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!incident) {
        throw new AppError("Incident not found", 404);
      }

      beforeSnapshot = incident.toObject() as Record<string, unknown>;

      if (data.title !== undefined) {
        incident.title = data.title.trim();
      }

      if (data.description !== undefined) {
        incident.description = data.description.trim();
      }

      if (data.category !== undefined) {
        incident.category = data.category.trim();
      }

      if (data.severity !== undefined) {
        incident.severity = data.severity;
      }

      if (data.priority !== undefined) {
        incident.priority = data.priority;
      }

      if (data.resolutionNotes !== undefined) {
        incident.resolutionNotes = data.resolutionNotes.trim();
      }

      await incident.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "UPDATE",
          module: "INCIDENT",
          resourceId: incident._id.toString(),
          resourceTitle: incident.title,
          description: `Updated incident: ${incident.title}`,
          before: beforeSnapshot,
          after: incident.toObject() as Record<string, unknown>,
          req
        },
        session
      );
    });

    const updatedIncident = await Incident.findOne({
      _id: id,
      organization: organizationId
    })
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

    if (!updatedIncident) {
      throw new AppError("Updated incident could not be retrieved", 500);
    }

    await invalidateIncidentCache(organizationId);

    return {
      incident: updatedIncident,
      before: beforeSnapshot
    };
  } finally {
    await session.endSession();
  }
};

// ASSIGN INCIDENT
export const assignIncidentRecord = async (
  id: string,
  assignedTo: string,
  userId: string,
  organizationId: string,
  req: Request
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid incident ID", 400);
  }

  if (!mongoose.isValidObjectId(assignedTo)) {
    throw new AppError("Invalid assigned user ID", 400);
  }

  const membership = await OrganizationMember.findOne({
    organization: organizationId,
    user: assignedTo,
    status: "active"
  });

  if (!membership) {
    throw new AppError(
      "Assigned user is not an active member of this organization",
      400
    );
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const incident = await Incident.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!incident) {
        throw new AppError("Incident not found", 404);
      }

      const beforeSnapshot = incident.toObject() as Record<string, unknown>;

      incident.assignedTo = new mongoose.Types.ObjectId(assignedTo);

      await incident.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "UPDATE",
          module: "INCIDENT",
          resourceId: incident._id.toString(),
          resourceTitle: incident.title,
          description: `Assigned incident "${incident.title}" to a team member`,
          before: beforeSnapshot,
          after: incident.toObject() as Record<string, unknown>,
          req
        },
        session
      );
    });

    const updatedIncident = await Incident.findOne({
      _id: id,
      organization: organizationId
    })
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

    if (!updatedIncident) {
      throw new AppError("Assigned incident could not be retrieved", 500);
    }

    await sendIncidentNotification(
      organizationId,
      assignedTo,
      "Incident Assigned",
      `You have been assigned incident "${updatedIncident.title}".`,
      `/incidents/${updatedIncident._id}`
    );

    await invalidateIncidentCache(organizationId);

    return updatedIncident;
  } finally {
    await session.endSession();
  }
};


export const updateIncidentStatus = async (
  id: string,
  data: {
    status: IncidentStatus;
    resolutionNotes?: string;
  },
  userId: string,
  organizationId: string,
  req: Request
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid incident ID", 400);
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const incident = await Incident.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!incident) {
        throw new AppError("Incident not found", 404);
      }

      const beforeSnapshot = incident.toObject() as Record<string, unknown>;

      incident.status = data.status;

      if (data.resolutionNotes !== undefined) {
        incident.resolutionNotes = data.resolutionNotes.trim();
      }

      if (data.status === "resolved") {
        incident.resolvedAt = new Date();
        incident.closedAt = null;
      } else if (data.status === "closed") {
        incident.closedAt = new Date();

        if (!incident.resolvedAt) {
          incident.resolvedAt = new Date();
        }
      } else {
        incident.resolvedAt = null;
        incident.closedAt = null;
      }

      await incident.save({ session });

      await appendAuditLogInTransaction(
        {
          userId,
          action: "UPDATE",
          module: "INCIDENT",
          resourceId: incident._id.toString(),
          resourceTitle: incident.title,
          description: `Changed incident status to ${data.status}: ${incident.title}`,
          before: beforeSnapshot,
          after: incident.toObject() as Record<string, unknown>,
          req
        },
        session
      );
    });

    const updatedIncident = await Incident.findOne({
      _id: id,
      organization: organizationId
    })
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

    if (!updatedIncident) {
      throw new AppError("Updated incident could not be retrieved", 500);
    }

    await invalidateIncidentCache(organizationId);

    return updatedIncident;
  } finally {
    await session.endSession();
  }
};

// DELETE INCIDENT
export const deleteIncidentRecord = async (
  id: string,
  userId: string,
  organizationId: string,
  req: Request
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid incident ID", 400);
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const incident = await Incident.findOne({
        _id: id,
        organization: organizationId
      }).session(session);

      if (!incident) {
        throw new AppError("Incident not found", 404);
      }

      const beforeSnapshot = incident.toObject() as Record<string, unknown>;

      await appendAuditLogInTransaction(
        {
          userId,
          action: "DELETE",
          module: "INCIDENT",
          resourceId: incident._id.toString(),
          resourceTitle: incident.title,
          description: `Deleted incident: ${incident.title}`,
          before: beforeSnapshot,
          after: null,
          req
        },
        session
      );

      await Incident.deleteOne(
        {
          _id: id,
          organization: organizationId
        },
        { session }
      );
    });

    await invalidateIncidentCache(organizationId);

    return true;
  } finally {
    await session.endSession();
  }
};
