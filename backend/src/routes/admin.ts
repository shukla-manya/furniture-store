import { Router } from "express";
import passport from "passport";
import { requireAdmin } from "../middleware/auth.js";
import { getDashboard, listOrders, getOrderById, listUsers, updateUserBlock, listCoupons } from "../controllers/adminController.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.get("/me", jwtAuth, requireAdmin, (req, res) => {
  res.json({ message: "Admin access granted", user: req.user });
});
router.get("/dashboard", jwtAuth, requireAdmin, getDashboard);
router.get("/orders", jwtAuth, requireAdmin, listOrders);
router.get("/orders/:id", jwtAuth, requireAdmin, getOrderById);
router.get("/users", jwtAuth, requireAdmin, listUsers);
router.patch("/users/:id/block", jwtAuth, requireAdmin, updateUserBlock);
router.get("/coupons", jwtAuth, requireAdmin, listCoupons);

export default router;
