
import { z } from "zod";

export const createComplianceFrameworkSchema = z.object({
  organizationId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),

  name: z
    .string()
    .trim()
    .min(3, "Framework name must be at least 3 characters")
    .max(100, "Framework name cannot exceed 100 characters"),

  code: z
    .string()
    .trim()
    .min(2, "Framework code is required")
    .max(30, "Framework code cannot exceed 30 characters")
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Framework code can only contain letters, numbers, hyphens and underscores"
    ),

  version: z
    .string()
    .trim()
    .max(20, "Version cannot exceed 20 characters")
    .optional(),

  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(1000, "Description cannot exceed 1000 characters"),

  status: z
    .enum(["active", "inactive", "archived"])
    .optional()
});

export const updateComplianceFrameworkSchema = z
  .object({
    name: z.string().trim().min(3).max(100).optional(),

    version: z.string().trim().max(20).optional(),

    description: z.string().trim().min(10).max(1000).optional(),

    status: z.enum(["active", "inactive", "archived"]).optional()
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required for update"
  );
