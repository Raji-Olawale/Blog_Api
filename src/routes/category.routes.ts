import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/authorize.middleware";
import {
  validate,
  validateParams,
  validateQuery,
} from "../middlewares/validate.middleware";
import {
  objectIdParamSchema,
  paginationQuerySchema,
} from "../validators/common.validator";
import {
  categoryParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from "../validators/category.validator";
import {
  createCategoryController,
  deleteCategoryController,
  getCategoryController,
  listCategoryController,
  listCategoryPostsController,
  updateCategoryController,
} from "../controllers/category.controller";

const router = Router();

router.get("/", listCategoryController);
router.post("/", authenticate, authorize("admin"), validate(createCategorySchema), createCategoryController);
router.get("/:idOrSlug/posts", validateParams(categoryParamSchema), validateQuery(paginationQuerySchema), listCategoryPostsController);
router.get("/:idOrSlug", validateParams(categoryParamSchema), getCategoryController);
router.patch("/:id", authenticate, authorize("admin"), validateParams(objectIdParamSchema), validate(updateCategorySchema), updateCategoryController);
router.delete("/:id", authenticate, authorize("admin"), validateParams(objectIdParamSchema), deleteCategoryController);

export default router;
