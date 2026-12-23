import { isValidObjectId } from "mongoose";
import { Category } from "../models/Category";
import { Post } from "../models/Post";
import { User } from "../models/User";
import { buildPagination, PaginationMetadata } from "../utils/pagination";
import { PaginationQuery } from "../validators/common.validator";
import { AppError } from "../utils/AppError";
import {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../validators/category.validator";

export const listCategories = async () =>
  Category.find({}).sort({ name: 1 }).lean();

export const getCategory = async (idOrSlug: string) => {
  const category = isValidObjectId(idOrSlug)
    ? await Category.findById(idOrSlug)
    : await Category.findOne({ slug: idOrSlug });

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  return category;
};

export const listCategoryPosts = async (
  idOrSlug: string,
  query: PaginationQuery
): Promise<{ posts: unknown[]; pagination: PaginationMetadata }> => {
  const category = isValidObjectId(idOrSlug)
    ? await Category.findById(idOrSlug).select("_id").lean()
    : await Category.findOne({ slug: idOrSlug }).select("_id").lean();

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  const inactiveUsers = await User.find({ isActive: false }).select("_id").lean();
  const inactiveAuthorIds = inactiveUsers.map((user) => user._id);
  const filter: Record<string, unknown> = {
    status: "published",
    category: category._id,
    author: { $nin: inactiveAuthorIds },
  };
  const skip = (query.page - 1) * query.limit;

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .select("title slug excerpt featuredImage status tags category author publishedAt viewCount likesCount createdAt")
      .populate("author", "name")
      .populate("category", "name slug")
      .sort({ publishedAt: -1 })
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

export const createCategory = async (input: CreateCategoryInput) => {
  try {
    return await Category.create(input);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new AppError("Category name or slug already exists", 409);
    }
    throw error;
  }
};

export const updateCategory = async (
  id: string,
  input: UpdateCategoryInput
) => {
  const category = await Category.findById(id);

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  category.set(input);

  try {
    await category.save();
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new AppError("Category name or slug already exists", 409);
    }
    throw error;
  }

  return category;
};

export const deleteCategory = async (id: string) => {
  const category = await Category.findById(id);

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  const postCount = await Post.countDocuments({ category: category._id });
  if (postCount > 0) {
    throw new AppError(
      `Category is used by ${postCount} ${postCount === 1 ? "post" : "posts"}`,
      409
    );
  }

  await category.deleteOne();
};
