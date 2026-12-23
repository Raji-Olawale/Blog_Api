import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import {
  getUserById,
  listPosts,
  listUsers,
  updateUserStatus,
} from "../services/admin.service";
import { AdminPostsQuery, AdminUsersQuery } from "../validators/admin.validator";

export const listAdminUsers = asyncHandler(
  async (req: Request, res: Response) => {
    const query = res.locals.query as AdminUsersQuery;
    const result = await listUsers(query);

    res.status(200).json({
      success: true,
      data: { users: result.users },
      pagination: result.pagination,
    });
  }
);

export const listAdminPosts = asyncHandler(
  async (_req: Request, res: Response) => {
    const query = res.locals.query as AdminPostsQuery;
    const result = await listPosts(query);

    res.status(200).json({
      success: true,
      data: { posts: result.posts },
      pagination: result.pagination,
    });
  }
);

export const getAdminUser = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = res.locals.params as { id: string };
    const user = await getUserById(id);

    res.status(200).json({
      success: true,
      data: { user },
    });
  }
);

export const updateAdminUserStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = res.locals.params as { id: string };
    const user = await updateUserStatus(
      req.user!.id,
      id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "User status updated successfully",
      data: { user },
    });
  }
);
