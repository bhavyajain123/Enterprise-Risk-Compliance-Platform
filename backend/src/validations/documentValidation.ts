
import {z} from "zod";

export const uploadDocumentSchema = z.object({organizationId: z
.string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),

  category: z.enum(["policy","compliance","audit","risk","contract","other"]).default("other"),

  description: z
    .string()
    .trim()
    .max(1000)
    .optional()
});

export const updateDocumentSchema = z.object({
  category: z.enum(["policy","compliance","audit","risk","contract","other"
  ]).optional(),

  description: z
    .string()
    .trim()
    .max(1000)
    .optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);
