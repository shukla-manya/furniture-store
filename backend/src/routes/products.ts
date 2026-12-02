import { Router } from "express";
import passport from "passport";
import {
  listProducts,
  getCategories,
  getFilterOptions,
  searchProducts,
  autocomplete,
  getRelatedProducts,
  getRecentlyViewed,
  getBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock,
} from "../controllers/productController.js";
import { listReviews, addReview, updateReview, deleteReview } from "../controllers/reviewController.js";
import { requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createProductSchema, updateProductSchema, updateStockSchema } from "../validators/product.js";
import { createReviewSchema, updateReviewSchema } from "../validators/review.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.get("/", listProducts);
router.get("/filters", getFilterOptions);
router.get("/categories", getCategories);
router.get("/search", searchProducts);
router.get("/autocomplete", autocomplete);
router.get("/related", getRelatedProducts);
router.get("/recently-viewed", getRecentlyViewed);
router.get("/:slug/reviews", listReviews);
router.post("/:slug/reviews", jwtAuth, validate(createReviewSchema), addReview);
router.patch("/:slug/reviews/me", jwtAuth, validate(updateReviewSchema), updateReview);
router.delete("/:slug/reviews/me", jwtAuth, deleteReview);
router.get("/:slug", getBySlug);

router.post("/", jwtAuth, requireAdmin, validate(createProductSchema), createProduct);
router.patch("/:id/stock", jwtAuth, requireAdmin, validate(updateStockSchema), updateStock);
router.patch("/:id", jwtAuth, requireAdmin, validate(updateProductSchema), updateProduct);
router.delete("/:id", jwtAuth, requireAdmin, deleteProduct);

export default router;
