import {z} from "zod";
export const addOrganizationMemberSchema= z.object({
     userId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),
  organizationId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),
  role: z.enum(["admin", "manager", "employee"]).default("employee")
});

export const updateOrganizationMemberSchema= z.object({
      role: z.enum(["admin", "manager", "employee"]).optional(),
  status: z.enum(["active", "suspended"]).optional()
}).refine((data)=> Object.keys(data).length>0,{message:"atleast one field is required"});