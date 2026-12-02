
import {z} from "zod";

const dueDateSchema = z.union([
  z.iso.date(),
  z.iso.datetime()
]);

export const createComplianceSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must contain at least 3 characters"),

  framework: z.enum(["ISO 27001","GDPR","DPDP","SOC 2"]),

  category: z
    .string()
    .trim()
    .min(2, "Category must contain at least 2 characters"),

  description: z
    .string()
    .trim()
    .min(10, "Description must contain at least 10 characters"),

  control: z
    .string()
    .trim()
    .min(5, "Control must contain at least 5 characters"),

  status: z.enum(["compliant","non-compliant","partially-compliant","not-assessed"]).optional(),

  dueDate: dueDateSchema.optional()
});

export const updateComplianceSchema = createComplianceSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required for update"
  );
