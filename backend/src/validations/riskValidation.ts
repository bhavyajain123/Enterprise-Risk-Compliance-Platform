import {z} from "zod";
export const createRiskSchema= z.object({
    title:z
    .string()
    .trim()
    .min(3,"title must contain atleast 3 chars"),
     description: z
    .string()
    .trim()
    .min(10, "Description must contain at least 10 characters"),

  category: z
    .string()
    .trim()
    .min(2, "Category is required"),

  likelihood: z
    .number()
    .int()
    .min(1, "Likelihood must be between 1 and 5")
    .max(5, "Likelihood must be between 1 and 5"),

  impact: z
    .number()
    .int()
    .min(1, "Impact must be between 1 and 5")
    .max(5, "Impact must be between 1 and 5")
});

export const updateRiskSchema= z.object({
      title: z.string().trim().min(3).optional(),
  description: z.string().trim().min(10).optional(),
  category: z.string().trim().min(2).optional(),

  likelihood: z.number().int().min(1).max(5).optional(),
  impact: z.number().int().min(1).max(5).optional(),

  status: z
    .enum(["open", "in-progress", "mitigated", "closed"])
    .optional()
}).refine((data)=> Object.keys(data).length>0, "atleast one field is req for update");