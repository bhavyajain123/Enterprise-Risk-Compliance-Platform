
import { z } from "zod";

export const createComplianceControlSchema = z.object({
  frameworkId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid framework ID"),

  controlId: z
    .string()
    .trim()
    .min(2, "Control ID is required")
    .max(30, "Control ID cannot exceed 30 characters")
    .regex(
      /^[A-Za-z0-9._-]+$/,
      "Control ID contains invalid characters"
    ),

  title: z
    .string()
    .trim()
    .min(3, "Control title must be at least 3 characters")
    .max(150, "Control title cannot exceed 150 characters"),

  category: z
    .string()
    .trim()
    .min(2, "Category is required")
    .max(100, "Category cannot exceed 100 characters"),

  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description cannot exceed 2000 characters"),

  mandatory: z.boolean().optional(),

  guidance: z
    .string()
    .trim()
    .max(2000, "Guidance cannot exceed 2000 characters")
    .optional()
});

export const updateComplianceControlSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    category: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    mandatory: z.boolean().optional(),
    guidance: z.string().trim().max(2000).optional()
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required for update"
  );
