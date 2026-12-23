import { z } from "zod";
import { paginationQuerySchema } from "./common.validator";

const tagsSchema = z
  .array(z.string().trim().toLowerCase().min(1))
  .max(10, "A post can have at most 10 tags")
  .optional()
  .transform((tags) =>
    tags ? [...new Set(tags.filter((tag) => tag.length > 0))] : undefined
  );

export const createPostSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(150, "Title cannot exceed 150 characters"),
    content: z.string().trim().min(1, "Content is required"),
    excerpt: z
      .string()
      .trim()
      .max(300, "Excerpt cannot exceed 300 characters")
      .optional(),
    featuredImage: z.string().url().optional().refine(
      (value) => value === undefined || /^https?:\/\//.test(value),
      "Featured image must be a valid HTTP or HTTPS URL"
    ),
    category: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Category must be a valid ObjectId"),
    tags: tagsSchema,
    status: z.enum(["draft", "published"]).default("draft"),
  })
  .strict()
  .refine(
    (input) =>
      input.status !== "published" ||
      (input.excerpt !== undefined && input.excerpt.length > 0),
    {
      message: "Excerpt is required to publish a post",
      path: ["excerpt"],
    }
  );

export const updatePostSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(150, "Title cannot exceed 150 characters")
      .optional(),
    content: z.string().trim().min(1, "Content is required").optional(),
    excerpt: z
      .string()
      .trim()
      .max(300, "Excerpt cannot exceed 300 characters")
      .optional(),
    featuredImage: z.string().url().optional().refine(
      (value) => value === undefined || /^https?:\/\//.test(value),
      "Featured image must be a valid HTTP or HTTPS URL"
    ),
    category: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Category must be a valid ObjectId")
      .optional(),
    tags: tagsSchema,
    status: z.enum(["draft", "published"]).optional(),
  })
  .strict()
  .refine((input) => Object.keys(input).length > 0, {
    message: "At least one field is required",
  });

export const postLikeParamSchema = z.object({
  postId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid post ObjectId"),
});

export const idOrSlugParamSchema = z.object({
  idOrSlug: z.string().trim().min(1, "Post identifier is required"),
});

export const minePostsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["draft", "published"]).optional(),
});

export const searchPostsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100, "Search query cannot exceed 100 characters").optional(),
  title: z.string().trim().max(100, "Title filter cannot exceed 100 characters").optional(),
  category: z.string().trim().min(1, "Category cannot be empty").optional(),
  tags: z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      return [...new Set(value.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 5);
    })
    .refine((tags) => tags === undefined || tags.length <= 5, {
      message: "At most 5 tags are allowed",
    }),
  sort: z.enum(["newest", "oldest"]).optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type MinePostsQuery = z.infer<typeof minePostsQuerySchema>;
export type SearchPostsQuery = z.infer<typeof searchPostsQuerySchema>;
