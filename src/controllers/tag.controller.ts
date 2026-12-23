import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { getPopularTags } from "../services/tag.service";

export const listPopularTagsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const tags = await getPopularTags();

    res.status(200).json({
      success: true,
      data: { tags },
    });
  }
);
