
import {z} from "zod";
export const createComplianceAssessmentSchema = z.object({
  controlId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid control ID"),

  status: z.enum(["compliant","non-compliant","partially-compliant"]),
  assessmentDate: z.coerce.date().optional(),
  dueDate: z.coerce.date().optional(),

  remarks: z
    .string()
    .trim()
    .min(10,"Remarks must be at least 10 characters")
    .max(2000,"Remarks cannot exceed 2000 characters"),

  recommendations: z
    .string()
    .trim()
    .max(2000, "Recommendations cannot exceed 2000 characters")
    .optional()
});

export const updateComplianceAssessmentSchema =z
  .object({
    status: z.enum(["compliant","non-compliant","partially-compliant"]).optional(),
    dueDate: z.coerce.date().nullable().optional(),

    remarks: z
      .string()
      .trim()
      .min(10)
      .max(2000)
      .optional(),

    recommendations: z
      .string()
      .trim()
      .max(2000)
      .optional()
  })
  .refine((data) => Object.keys(data).length > 0,"At least one field is required for update");

export const attachAssessmentEvidenceSchema = z.object({
  documentId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid document ID")
});

export const assessmentEvidenceParamsSchema = z.object({
  id: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid assessment ID"),

  documentId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid document ID")
});
