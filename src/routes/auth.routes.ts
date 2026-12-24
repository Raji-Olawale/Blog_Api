import { Router } from "express";
import { validate } from "../middlewares/validate.middleware";
import { authenticate } from "../middlewares/auth.middleware";
import { register, login, getMe, logout } from "../controllers/auth.controller";
import { registerSchema, loginSchema } from "../validators/auth.validator";
import { loginLimiter, registerLimiter } from "../middlewares/rateLimit.middleware";

const router = Router();

router.post("/register", registerLimiter, validate(registerSchema), register);
router.post("/login", loginLimiter, validate(loginSchema), login);
router.get("/user", authenticate, getMe);
router.post("/logout", authenticate, logout);

export default router;

