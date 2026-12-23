import { Types } from "mongoose";
import { User } from "../models/User";
import { Category } from "../models/Category";
import { Post, IPost } from "../models/Post";
import { Comment } from "../models/Comments";
import { Like } from "../models/Like";
import { AppError } from "../utils/AppError";
import { isAuthorActive } from "../utils/author";
import { buildPagination, PaginationMetadata } from "../utils/pagination";
import {
  CreatePostInput,
  SearchPostsQuery,
  UpdatePostInput,
} from "../validators/post.validator";

const summaryFields = "title slug excerpt featuredImage status tags category author publishedAt viewCount likesCount createdAt";

const canManagePost = (post: IPost & { author: Types.ObjectId }, userId: string, role: string): boolean =>
  post.author.toString() === userId || role === "admin";

const findCategoryOrThrow = async (categoryId: string) => {
  const category = await Category.findById(categoryId).select("_id").lean();
  if (!category) {
    throw new AppError("Category does not exist", 400);
  }
  return category;
};

export const createPost = async (authorId: string, input: CreatePostInput) => {
  await findCategoryOrThrow(input.category);

  const post = await Post.create({
    title: input.title,
    content: input.content,
    excerpt: input.excerpt,
    featuredImage: input.featuredImage,
    category: input.category,
    tags: input.tags,
    status: input.status,
    author: authorId,
  });

  await post.populate([
    { path: "author", select: "name" },
    { path: "category", select: "name slug" },
  ]);

  return post;
};

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const searchPublishedPosts = async (
  query: SearchPostsQuery
): Promise<{ posts: unknown[]; pagination: PaginationMetadata }> => {
  const inactiveUsers = await User.find({ isActive: false }).select("_id").lean();
  const inactiveAuthorIds = inactiveUsers.map((user) => user._id);
  const filter: Record<string, unknown> = {
    status: "published",
    author: { $nin: inactiveAuthorIds },
  };

  if (query.title) {
    filter.title = { $regex: escapeRegExp(query.title), $options: "i" };
  }

  if (query.q) {
    filter.$text = { $search: query.q };
  }

  if (query.category) {
    if (/^[0-9a-fA-F]{24}$/.test(query.category)) {
      filter.category = query.category;
    } else {
      const category = await Category.findOne({ slug: query.category })
        .select("_id")
        .lean();

      if (!category) {
        throw new AppError("Category not found", 404);
      }
      filter.category = category._id;
    }
  }

  if (query.tags && query.tags.length > 0) {
    filter.tags = { $in: query.tags };
  }

  const skip = (query.page - 1) * query.limit;
  let postsQuery = Post.find(filter)
    .select(summaryFields)
    .populate("author", "name")
    .populate("category", "name slug");

  if (query.q && !query.sort) {
    postsQuery = Post.find(filter)
      .select(`${summaryFields} score`)
      .select({ score: { $meta: "textScore" } })
      .populate("author", "name")
      .populate("category", "name slug")
      .sort({ score: { $meta: "textScore" }, publishedAt: -1 });
  } else if (query.sort === "oldest") {
    postsQuery = postsQuery.sort({ publishedAt: 1 });
  } else {
    postsQuery = postsQuery.sort({ publishedAt: -1 });
  }

  const [posts, total] = await Promise.all([
    postsQuery.skip(skip).limit(query.limit).lean(),
    Post.countDocuments(filter),
  ]);

  return {
    posts,
    pagination: buildPagination(total, query.page, query.limit),
  };
};

export interface MinePostQuery {
  page: number;
  limit: number;
  status?: "draft" | "published";
}

export const listMyPosts = async (
  authorId: string,
  query: MinePostQuery
): Promise<{ posts: unknown[]; pagination: PaginationMetadata }> => {
  const filter: Record<string, unknown> = { author: authorId };
  if (query.status) {
    filter.status = query.status;
  }

  const skip = (query.page - 1) * query.limit;
  const [posts, total] = await Promise.all([
    Post.find(filter)
      .select(summaryFields)
      .populate("author", "name")
      .populate("category", "name slug")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Post.countDocuments(filter),
  ]);

  return {
    posts,
    pagination: buildPagination(total, query.page, query.limit),
  };
};

export const getPostByIdOrSlug = async (
  idOrSlug: string,
  viewer?: { id: string; role: string }
) => {
  const post = /^[0-9a-fA-F]{24}$/.test(idOrSlug)
    ? await Post.findById(idOrSlug)
    : await Post.findOne({ slug: idOrSlug });

  if (!post) {
    throw new AppError("Post not found", 404);
  }

  if (
    post.status === "published" &&
    viewer?.role !== "admin" &&
    !(await isAuthorActive(post.author))
  ) {
    throw new AppError("Post not found", 404);
  }

  if (post.status === "draft") {
    const isAuthor = viewer?.id === post.author.toString();
    const isAdmin = viewer?.role === "admin";
    if (!isAuthor && !isAdmin) {
      throw new AppError("Post not found", 404);
    }
  }

  await post.populate([
    { path: "author", select: "name" },
    { path: "category", select: "name slug" },
  ]);

  let viewCount = post.viewCount;

  if (post.status === "published") {
    const isAuthor = viewer?.id === post.author.toString();

    if (!isAuthor) {
      const updatedPost = await Post.findByIdAndUpdate(
        post._id,
        { $inc: { viewCount: 1 } },
        { returnDocument: "after", runValidators: true }
      ).select("viewCount").lean();

      viewCount = updatedPost?.viewCount ?? viewCount + 1;
    }
  }

  if (!viewer) {
    return { ...post.toObject(), viewCount, likedByMe: false };
  }

  const liked = await Like.exists({ user: viewer.id, post: post._id });
  return { ...post.toObject(), viewCount, likedByMe: Boolean(liked) };
};

export const likePost = async (postId: string, userId: string) => {
  const post = await Post.findOne({ _id: postId, status: "published" })
    .select("_id likesCount author")
    .lean();

  if (!post) {
    throw new AppError("Post not found", 404);
  }

  if (!(await isAuthorActive(post.author))) {
    throw new AppError("Post not found", 404);
  }

  try {
    await Like.create({ user: userId, post: post._id });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new AppError("You already liked this post", 409);
    }
    throw error;
  }

  const updated = await Post.findByIdAndUpdate(
    post._id,
    { $inc: { likesCount: 1 } },
    { returnDocument: "after", runValidators: true }
  ).select("likesCount").lean();

  return { liked: true, likesCount: updated?.likesCount ?? post.likesCount + 1 };
};

export const unlikePost = async (postId: string, userId: string) => {
  const post = await Post.findOne({ _id: postId, status: "published" })
    .select("_id likesCount author")
    .lean();

  if (!post) {
    throw new AppError("Post not found", 404);
  }

  if (!(await isAuthorActive(post.author))) {
    throw new AppError("Post not found", 404);
  }

  const deleted = await Like.findOneAndDelete({ user: userId, post: post._id });
  if (!deleted) {
    throw new AppError("You have not liked this post", 404);
  }

  const updated = await Post.findByIdAndUpdate(
    post._id,
    { $inc: { likesCount: -1 } },
    { returnDocument: "after", runValidators: true }
  ).select("likesCount").lean();

  return { liked: false, likesCount: Math.max(updated?.likesCount ?? post.likesCount - 1, 0) };
};

export const updatePost = async (
  postId: string,
  userId: string,
  role: string,
  input: UpdatePostInput
) => {
  const post = await Post.findById(postId);

  if (!post) {
    throw new AppError("Post not found", 404);
  }

  if (!canManagePost(post as IPost & { author: Types.ObjectId }, userId, role)) {
    if (post.status === "published") {
      throw new AppError("You cannot edit another user's published post", 403);
    }
    throw new AppError("Post not found", 404);
  }

  if (input.category) {
    await findCategoryOrThrow(input.category);
  }

  post.set(input);
  await post.save();

  await post.populate([
    { path: "author", select: "name" },
    { path: "category", select: "name slug" },
  ]);

  return post;
};

export const deletePost = async (
  postId: string,
  userId: string,
  role: string
) => {
  const post = await Post.findById(postId);

  if (!post) {
    throw new AppError("Post not found", 404);
  }

  if (!canManagePost(post as IPost & { author: Types.ObjectId }, userId, role)) {
    if (post.status === "published") {
      throw new AppError("You cannot delete another user's published post", 403);
    }
    throw new AppError("Post not found", 404);
  }

  await Promise.all([
    Comment.deleteMany({ post: post._id }),
    Like.deleteMany({ post: post._id }),
  ]);
  await post.deleteOne();
};
