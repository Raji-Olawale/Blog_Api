import { Router } from "express";
import { listPopularTagsController } from "../controllers/tag.controller";

const router = Router();

router.get("/", listPopularTagsController);

export default router;
