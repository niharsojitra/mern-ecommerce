import { Router } from "express";
import { register, login, refresh, logout, getMe } from "../controllers/authController.js";
import { protect } from "../middleware-1/auth.js";
import { validate } from "../middleware-1/validate.js";
import { authLimiter } from "../middleware-1/rateLimit.js";
import { registerSchema, loginSchema } from "../validators/schemas.js";

const router = Router();
router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", protect, getMe);

export default router;