import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { updateProfileSchema } from "../validators/user.validator";
import { changePasswordSchema } from "../validators/auth.validator";
import { changeMyPassword, updateMyProfile } from "../controllers/user.controller";
import { passwordLimiter } from "../middlewares/rateLimit.middleware";

const router = Router();

router.use(authenticate);
router.patch("/user", validate(updateProfileSchema), updateMyProfile);
router.patch("/user/password", passwordLimiter, validate(changePasswordSchema), changeMyPassword);

export default router;
