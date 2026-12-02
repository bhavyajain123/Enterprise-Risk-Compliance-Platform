import {z} from "zod";

const auditDateSchema= z.union([z.iso.date(), z.iso.datetime()]);

const auditFieldsSchema= z.object({
    title:z
    .string()
    .trim()
    .min(3,"title must contain atleast 3 chars"),
    framework:z.enum([  "ISO 27001","GDPR", "DPDP","SOC 2"]),
    scope:z
    .string()
    .trim()
    .min(5,"Scope must contain atleast 5 chars"),
    auditor:z
    .string()
    .trim()
    .min(2,"auditor name must contain atleast 2 characters"),

    startDate: auditDateSchema,
    endDate: auditDateSchema,
    findings:z.string().optional()

});

export const createAuditSchema = auditFieldsSchema.superRefine(
  (data, ctx) => {
    if (new Date(data.endDate) < new Date(data.startDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date"
      });
    }
  }
);

export const updateAuditSchema = auditFieldsSchema
  .extend({
    status: z.enum(["planned","in-progress","completed","cancelled"]).optional()
  })
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required for update"
  )
  .superRefine((data, ctx) => {
    if (
      data.startDate &&
      data.endDate &&
      new Date(data.endDate) < new Date(data.startDate)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date"
      });
    }
  });