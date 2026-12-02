import { Router } from "express";
import passport from "passport";
import { list, create, update, remove } from "../controllers/addressController.js";
import { validate } from "../middleware/validate.js";
import { addressSchema, addressUpdateSchema } from "../validators/address.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.get("/", jwtAuth, list);
router.post("/", jwtAuth, validate(addressSchema), create);
router.patch("/:id", jwtAuth, validate(addressUpdateSchema), update);
router.delete("/:id", jwtAuth, remove);

export default router;
