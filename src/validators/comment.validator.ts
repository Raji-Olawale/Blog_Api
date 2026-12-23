import { z } from "zod";
import { paginationQuerySchema } from "./common.validator";

export const createCommentSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, "Comment content is required")
      .max(1000, "Comment cannot exceed 1000 characters"),
  })
  .strict();

export const updateCommentSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, "Comment content is required")
      .max(1000, "Comment cannot exceed 1000 characters"),
  })
  .strict();

export const commentPostParamSchema = z.object({
  postId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid post ObjectId"),
});

export const commentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid comment ObjectId"),
});

export const adminCommentsQuerySchema = paginationQuerySchema.extend({
  post: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid post ObjectId")
    .optional(),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;
export type AdminCommentsQuery = z.infer<typeof adminCommentsQuerySchema>;
