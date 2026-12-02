import {z} from "zod";
export const createOrganizationSchema= z.object({
      name: z.string().trim().min(2).max(100),
  industry: z.string().trim().min(2).max(100),
  website: z.string().url().optional()
});
export const updateOrganizationSchema=z
.object({
     name: z.string().trim().min(2).max(100).optional(),
    industry: z.string().trim().min(2).max(100).optional(),
    website: z.string().url().optional(),
    status: z.enum(["active", "inactive"]).optional()
}).refine((data)=> Object.keys(data).length>0,{message:"atleast one field is req"});