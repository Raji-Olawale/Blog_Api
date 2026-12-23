import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/authorize.middleware";
import {
  validate,
  validateParams,
  validateQuery,
} from "../middlewares/validate.middleware";
import { objectIdParamSchema } from "../validators/common.validator";
import {
  adminPostsQuerySchema,
  adminUsersQuerySchema,
  updateUserStatusSchema,
} from "../validators/admin.validator";
import {
  getAdminUser,
  listAdminPosts,
  listAdminUsers,
  updateAdminUserStatus,
} from "../controllers/admin.controller";
import { listAdminCommentsController } from "../controllers/comment.controller";
import { adminCommentsQuerySchema } from "../validators/comment.validator";

const router = Router();

router.use(authenticate, authorize("admin"));

router.get(
  "/comments",
  validateQuery(adminCommentsQuerySchema),
  listAdminCommentsController
);

router.get(
  "/posts",
  validateQuery(adminPostsQuerySchema),
  listAdminPosts
);

router.get(
  "/users",
  validateQuery(adminUsersQuerySchema),
  listAdminUsers
);
router.get(
  "/users/:id",
  validateParams(objectIdParamSchema),
  getAdminUser
);
router.patch(
  "/users/:id/status",
  validateParams(objectIdParamSchema),
  validate(updateUserStatusSchema),
  updateAdminUserStatus
);

export default router;
