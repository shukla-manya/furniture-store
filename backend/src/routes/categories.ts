import { Router } from "express";
import passport from "passport";
import {
  listCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.get("/", listCategories);
router.get("/:slug", getCategoryBySlug);

router.post("/", jwtAuth, requireAdmin, createCategory);
router.patch("/:id", jwtAuth, requireAdmin, updateCategory);
router.delete("/:id", jwtAuth, requireAdmin, deleteCategory);

export default router;
