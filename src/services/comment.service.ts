import { Comment } from "../models/Comments";
import { Post } from "../models/Post";
import { AppError } from "../utils/AppError";
import { isAuthorActive } from "../utils/author";
import { buildPagination, PaginationMetadata } from "../utils/pagination";
import {
  AdminCommentsQuery,
  CreateCommentInput,
  UpdateCommentInput,
} from "../validators/comment.validator";

const requirePublishedPost = async (postId: string) => {
  const post = await Post.findOne({ _id: postId, status: "published" })
    .select("_id author")
    .lean();

  if (!post) {
    throw new AppError("Post not found", 404);
  }

  if (!(await isAuthorActive(post.author))) {
    throw new AppError("Post not found", 404);
  }

  return post;
};

export const createComment = async (
  postId: string,
  authorId: string,
  input: CreateCommentInput
) => {
  await requirePublishedPost(postId);

  const comment = await Comment.create({
    content: input.content,
    author: authorId,
    post: postId,
  });

  await comment.populate("author", "name");
  return comment;
};

export const listComments = async (
  postId: string,
  page: number,
  limit: number
): Promise<{ comments: unknown[]; pagination: PaginationMetadata }> => {
  await requirePublishedPost(postId);

  const filter: Record<string, unknown> = { post: postId };
  const skip = (page - 1) * limit;

  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .populate("author", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Comment.countDocuments(filter),
  ]);

  return {
    comments,
    pagination: buildPagination(total, page, limit),
  };
};

export const updateComment = async (
  commentId: string,
  userId: string,
  input: UpdateCommentInput
) => {
  const comment = await Comment.findById(commentId);

  if (!comment) {
    throw new AppError("Comment not found", 404);
  }

  if (comment.author.toString() !== userId) {
    throw new AppError("You do not have permission to edit this comment", 403);
  }

  comment.set(input);
  await comment.save();
  await comment.populate("author", "name");
  return comment;
};

export const deleteComment = async (
  commentId: string,
  userId: string,
  role: string
) => {
  const comment = await Comment.findById(commentId);

  if (!comment) {
    throw new AppError("Comment not found", 404);
  }

  if (comment.author.toString() !== userId && role !== "admin") {
    throw new AppError("You do not have permission to delete this comment", 403);
  }

  await comment.deleteOne();
};

export const listAdminComments = async (query: AdminCommentsQuery) => {
  const filter: Record<string, unknown> = {};
  if (query.post) {
    filter.post = query.post;
  }

  const skip = (query.page - 1) * query.limit;

  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .populate("author", "name")
      .populate("post", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Comment.countDocuments(filter),
  ]);

  return {
    comments,
    pagination: buildPagination(total, query.page, query.limit),
  };
};
