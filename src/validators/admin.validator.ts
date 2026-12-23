import { z } from "zod";
import { paginationQuerySchema } from "./common.validator";

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  role: z.enum(["user", "admin"]).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

export const adminPostsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["draft", "published"]).optional(),
  author: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Author must be a valid ObjectId")
    .optional(),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;
export type AdminPostsQuery = z.infer<typeof adminPostsQuerySchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
