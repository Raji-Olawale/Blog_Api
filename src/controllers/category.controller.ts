import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { PaginationQuery } from "../validators/common.validator";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  listCategoryPosts,
  updateCategory,
} from "../services/category.service";

export const listCategoryController = asyncHandler(
  async (_req: Request, res: Response) => {
    const categories = await listCategories();
    res.status(200).json({
      success: true,
      data: { categories },
    });
  }
);

export const getCategoryController = asyncHandler(
  async (req: Request, res: Response) => {
    const { idOrSlug } = res.locals.params as { idOrSlug: string };
    const category = await getCategory(idOrSlug);

    res.status(200).json({
      success: true,
      data: { category },
    });
  }
);

export const listCategoryPostsController = asyncHandler(
  async (req: Request, res: Response) => {
    const { idOrSlug } = res.locals.params as { idOrSlug: string };
    const query = res.locals.query as PaginationQuery;
    const result = await listCategoryPosts(idOrSlug, query);

    res.status(200).json({
      success: true,
      data: { posts: result.posts },
      pagination: result.pagination,
    });
  }
);

export const createCategoryController = asyncHandler(
  async (req: Request, res: Response) => {
    const category = await createCategory(req.body);

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: { category },
    });
  }
);

export const updateCategoryController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = res.locals.params as { id: string };
    const category = await updateCategory(id, req.body);

    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: { category },
    });
  }
);

export const deleteCategoryController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = res.locals.params as { id: string };
    await deleteCategory(id);

    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  }
);
