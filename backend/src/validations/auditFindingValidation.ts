import {z}  from "zod";
const objectIdSchema=z
.string()
.regex(/^[0-9a-fA-F]{24}$/, "Invalid audit ID");

const dueDateSchema= z.union([z.iso.date(), z.iso.datetime()]);

const findingFieldsSchema= z.object({
    audit:objectIdSchema,
    title:z
    .string()
    .trim()
    .min(3,"title must contain atleast 3 chars"),
      description: z
    .string()
    .trim()
    .min(10, "Description must contain at least 10 characters"),

  severity: z.enum([
    "low",
    "medium",
    "high",
    "critical"
  ]),

  evidence: z.string().optional(),

  correctiveAction: z
    .string()
    .trim()
    .min(5, "Corrective action must contain at least 5 characters"),

  assignedTo: z
    .string()
    .trim()
    .min(2, "Assigned person or team is required"),

  dueDate: dueDateSchema
});

export const createFindingSchema= findingFieldsSchema;
export const updateFindingSchema= findingFieldsSchema
.extend({
    status:z.enum([
             "open",
      "in-progress",
      "resolved",
      "closed"
 
    ]).optional()
})
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required for update"
  );