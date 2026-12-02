import { Router } from "express";
import passport from "passport";
import { register, login, me, updateProfile, refresh, logout, forgotPassword, resetPassword, signAccessToken } from "../controllers/authController.js";
import { env } from "../config/env.js";
import { authLimiter, passwordResetLimiter } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { registerSchema, loginSchema, refreshSchema, updateProfileSchema, forgotPasswordSchema, resetPasswordSchema } from "../validators/auth.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);

router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
  "/google/callback",
  passport.authenticate("google", { session: false }),
  async (req, res) => {
    const user = req.user!;
    const accessToken = signAccessToken(user);
    res.redirect(`${env.frontendUrl}/auth/callback?token=${encodeURIComponent(accessToken)}`);
  }
);

router.get("/me", jwtAuth, me);
router.patch("/me", jwtAuth, validate(updateProfileSchema), updateProfile);
router.post("/refresh", validate(refreshSchema), refresh);
router.post("/logout", logout);
router.post("/forgot-password", passwordResetLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", passwordResetLimiter, validate(resetPasswordSchema), resetPassword);

export default router;
