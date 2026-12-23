import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import {
  createPost,
  deletePost,
  getPostByIdOrSlug,
  listMyPosts,
  likePost,
  searchPublishedPosts,
  unlikePost,
  updatePost,
  MinePostQuery,
} from "../services/post.service";
import { SearchPostsQuery } from "../validators/post.validator";

export const createPostController = asyncHandler(
  async (req: Request, res: Response) => {
    const post = await createPost(req.user!.id, req.body);

    res.status(201).json({
      success: true,
      message: "Post created successfully",
      data: { post },
    });
  }
);

export const listPostsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const query = res.locals.query as SearchPostsQuery;
    const result = await searchPublishedPosts(query);

    res.status(200).json({
      success: true,
      data: { posts: result.posts },
      pagination: result.pagination,
    });
  }
);

export const listMineController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = res.locals.query as MinePostQuery;
    const result = await listMyPosts(req.user!.id, query);

    res.status(200).json({
      success: true,
      data: { posts: result.posts },
      pagination: result.pagination,
    });
  }
);

export const getPostController = asyncHandler(
  async (req: Request, res: Response) => {
    const { idOrSlug } = res.locals.params as { idOrSlug: string };
    const viewer = req.user
      ? { id: req.user.id, role: req.user.role }
      : undefined;
    const post = await getPostByIdOrSlug(idOrSlug, viewer);

    res.status(200).json({
      success: true,
      data: { post },
    });
  }
);

export const likePostController = asyncHandler(
  async (req: Request, res: Response) => {
    const { postId } = res.locals.params as { postId: string };
    const result = await likePost(postId, req.user!.id);

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const unlikePostController = asyncHandler(
  async (req: Request, res: Response) => {
    const { postId } = res.locals.params as { postId: string };
    const result = await unlikePost(postId, req.user!.id);

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const updatePostController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = res.locals.params as { id: string };
    const post = await updatePost(
      id,
      req.user!.id,
      req.user!.role,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Post updated successfully",
      data: { post },
    });
  }
);

export const deletePostController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = res.locals.params as { id: string };
    await deletePost(id, req.user!.id, req.user!.role);

    res.status(200).json({
      success: true,
      message: "Post deleted successfully",
    });
  }
);
