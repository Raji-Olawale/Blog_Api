import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { PaginationQuery } from "../validators/common.validator";
import { AdminCommentsQuery } from "../validators/comment.validator";
import {
  createComment,
  deleteComment,
  listAdminComments,
  listComments,
  updateComment,
} from "../services/comment.service";

export const createCommentController = asyncHandler(
  async (req: Request, res: Response) => {
    const { postId } = res.locals.params as { postId: string };
    const comment = await createComment(postId, req.user!.id, req.body);

    res.status(201).json({
      success: true,
      message: "Comment created successfully",
      data: { comment },
    });
  }
);

export const listCommentsController = asyncHandler(
  async (req: Request, res: Response) => {
    const { postId } = res.locals.params as { postId: string };
    const query = res.locals.query as PaginationQuery;
    const result = await listComments(postId, query.page, query.limit);

    res.status(200).json({
      success: true,
      data: { comments: result.comments },
      pagination: result.pagination,
    });
  }
);

export const updateCommentController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = res.locals.params as { id: string };
    const comment = await updateComment(id, req.user!.id, req.body);

    res.status(200).json({
      success: true,
      message: "Comment updated successfully",
      data: { comment },
    });
  }
);

export const deleteCommentController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = res.locals.params as { id: string };
    await deleteComment(id, req.user!.id, req.user!.role);

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    });
  }
);

export const listAdminCommentsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const query = res.locals.query as AdminCommentsQuery;
    const result = await listAdminComments(query);

    res.status(200).json({
      success: true,
      data: { comments: result.comments },
      pagination: result.pagination,
    });
  }
);
