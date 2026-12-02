
import { z } from "zod";

const incidentSeverity = z.enum([
  "low",
  "medium",
  "high",
  "critical"
]);

const incidentPriority = z.enum([
  "low",
  "medium",
  "high",
  "urgent"
]);

const incidentStatus = z.enum([
  "open",
  "investigating",
  "resolved",
  "closed"
]);

export const createIncidentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must contain at least 3 characters")
    .max(150, "Title cannot exceed 150 characters"),

  description: z
    .string()
    .trim()
    .min(10, "Description must contain at least 10 characters"),

  category: z
    .string()
    .trim()
    .min(2, "Category is required"),

  severity: incidentSeverity.default("medium"),

  priority: incidentPriority.default("medium")
});

export const updateIncidentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3)
    .max(150)
    .optional(),

  description: z
    .string()
    .trim()
    .min(10)
    .optional(),

  category: z
    .string()
    .trim()
    .min(2)
    .optional(),

  severity: incidentSeverity.optional(),

  priority: incidentPriority.optional(),

  resolutionNotes: z
    .string()
    .trim()
    .max(2000)
    .optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required for update"
);

export const assignIncidentSchema = z.object({
  assignedTo: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID")
});

export const updateIncidentStatusSchema = z.object({
  status: incidentStatus,

  resolutionNotes: z
    .string()
    .trim()
    .max(2000)
    .optional()
});
