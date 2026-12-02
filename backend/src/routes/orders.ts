import { Router } from "express";
import passport from "passport";
import { create, confirm, list, getById, updateStatus, refundOrder } from "../controllers/orderController.js";
import { requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createOrderSchema, confirmPaymentSchema, updateOrderStatusSchema } from "../validators/order.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.post("/", jwtAuth, validate(createOrderSchema), create);
router.get("/", jwtAuth, list);
router.patch("/:id/confirm", jwtAuth, validate(confirmPaymentSchema), confirm);
router.patch("/:id/status", jwtAuth, validate(updateOrderStatusSchema), updateStatus);
router.patch("/:id/refund", jwtAuth, requireAdmin, refundOrder);
router.get("/:id", jwtAuth, getById);

export default router;
