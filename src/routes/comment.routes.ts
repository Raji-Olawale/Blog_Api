import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import {
  validate,
  validateParams,
  validateQuery,
} from "../middlewares/validate.middleware";
import { paginationQuerySchema } from "../validators/common.validator";
import {
  commentIdParamSchema,
  commentPostParamSchema,
  createCommentSchema,
  updateCommentSchema,
} from "../validators/comment.validator";
import {
  createCommentController,
  deleteCommentController,
  listCommentsController,
  updateCommentController,
} from "../controllers/comment.controller";

export const nestedCommentRouter = Router();

nestedCommentRouter.post("/:postId/comments", authenticate, validateParams(commentPostParamSchema), validate(createCommentSchema), createCommentController);
nestedCommentRouter.get("/:postId/comments", validateParams(commentPostParamSchema), validateQuery(paginationQuerySchema), listCommentsController);

export const flatCommentRouter = Router();

flatCommentRouter.patch("/:id", authenticate, validateParams(commentIdParamSchema), validate(updateCommentSchema), updateCommentController);
flatCommentRouter.delete("/:id", authenticate, validateParams(commentIdParamSchema), deleteCommentController);
