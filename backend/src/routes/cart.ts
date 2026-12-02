import { Router } from "express";
import passport from "passport";
import {
  getCart,
  updateCart,
  addItem,
  removeItem,
  updateItemQuantity,
  syncCart,
} from "../controllers/cartController.js";
import { validate } from "../middleware/validate.js";
import { updateCartSchema, addItemSchema, updateItemQuantitySchema } from "../validators/cart.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.get("/", jwtAuth, getCart);
router.put("/", jwtAuth, validate(updateCartSchema), updateCart);
router.post("/sync", jwtAuth, validate(updateCartSchema), syncCart);
router.post("/items", jwtAuth, validate(addItemSchema), addItem);
router.patch("/items/:slug", jwtAuth, validate(updateItemQuantitySchema), updateItemQuantity);
router.delete("/items/:slug", jwtAuth, removeItem);

export default router;
