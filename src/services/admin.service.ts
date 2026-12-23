import { User } from "../models/User";
import { AppError } from "../utils/AppError";
import { buildPagination } from "../utils/pagination";
import { Post } from "../models/Post";
import {
  AdminPostsQuery,
  AdminUsersQuery,
  UpdateUserStatusInput,
} from "../validators/admin.validator";

const safeUserFields = "name email role isActive createdAt";

export const listUsers = async (query: AdminUsersQuery) => {
  const filter: Record<string, unknown> = {};

  if (query.role) {
    filter.role = query.role;
  }
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive;
  }

  const skip = (query.page - 1) * query.limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(safeUserFields)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: buildPagination(total, query.page, query.limit),
  };
};

export const listPosts = async (query: AdminPostsQuery) => {
  const filter: Record<string, unknown> = {};

  if (query.status) {
    filter.status = query.status;
  }
  if (query.author) {
    filter.author = query.author;
  }

  const skip = (query.page - 1) * query.limit;

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .select("title slug excerpt featuredImage status tags category author publishedAt viewCount likesCount createdAt")
      .populate("author", "name")
      .populate("category", "name slug")
      .sort({ publishedAt: -1, createdAt: -1 })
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

export const getUserById = async (userId: string) => {
  const user = await User.findById(userId).select(safeUserFields).lean();

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const updateUserStatus = async (
  adminId: string,
  userId: string,
  input: UpdateUserStatusInput
) => {
  if (adminId === userId && input.isActive === false) {
    throw new AppError("You cannot deactivate your own account", 400);
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { isActive: input.isActive },
    { returnDocument: "after", runValidators: true }
  )
    .select(safeUserFields)
    .lean();

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};
