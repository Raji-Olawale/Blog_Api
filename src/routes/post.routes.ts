import { Router } from "express";
import { authenticate, optionalAuth } from "../middlewares/auth.middleware";
import {
  validate,
  validateParams,
  validateQuery,
} from "../middlewares/validate.middleware";
import { objectIdParamSchema } from "../validators/common.validator";
import {
  createPostSchema,
  idOrSlugParamSchema,
  minePostsQuerySchema,
  postLikeParamSchema,
  searchPostsQuerySchema,
  updatePostSchema,
} from "../validators/post.validator";
import {
  createPostController,
  deletePostController,
  getPostController,
  listMineController,
  likePostController,
  listPostsController,
  unlikePostController,
  updatePostController,
} from "../controllers/post.controller";

const router = Router();

router.post("/", authenticate, validate(createPostSchema), createPostController);
router.get("/", validateQuery(searchPostsQuerySchema), listPostsController);
router.get("/mine", authenticate, validateQuery(minePostsQuerySchema), listMineController);
router.post("/:postId/like", authenticate, validateParams(postLikeParamSchema), likePostController);
router.delete("/:postId/like", authenticate, validateParams(postLikeParamSchema), unlikePostController);
router.get("/:idOrSlug", validateParams(idOrSlugParamSchema), optionalAuth, getPostController);
router.patch("/:id", authenticate, validateParams(objectIdParamSchema), validate(updatePostSchema), updatePostController);
router.delete("/:id", authenticate, validateParams(objectIdParamSchema), deletePostController);

export default router;
