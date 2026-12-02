import { Router } from "express";
import passport from "passport";
import { createCoupon, validateCoupon } from "../controllers/couponController.js";
import { requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { validateCouponSchema, createCouponSchema } from "../validators/coupon.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.post("/validate", validate(validateCouponSchema), validateCoupon);
router.post("/", jwtAuth, requireAdmin, validate(createCouponSchema), createCoupon);

export default router;
