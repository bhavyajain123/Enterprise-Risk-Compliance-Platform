import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const idParamsSchema = z.object({
  id: objectIdSchema
});

export const organizationIdParamsSchema = z.object({
  organizationId: objectIdSchema
});

export const organizationMemberParamsSchema = z.object({
  organizationId: objectIdSchema,
  memberId: objectIdSchema
});

export const controlIdParamsSchema = z.object({
  controlId: objectIdSchema
});

export const frameworkIdParamsSchema = z.object({
  frameworkId: objectIdSchema
});