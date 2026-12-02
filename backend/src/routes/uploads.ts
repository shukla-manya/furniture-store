import { Router, type Request, type Response, type NextFunction } from "express";
import passport from "passport";
import { requireAdmin } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";
import { uploadImage as uploadImageHandler } from "../controllers/uploadController.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

function handleUploadError(err: Error, _req: Request, res: Response, next: NextFunction): void {
  if (err) {
    res.status(400).json({ error: err.message || "Upload failed" });
    return;
  }
  next();
}

router.post("/image", jwtAuth, requireAdmin, uploadImage, handleUploadError, uploadImageHandler);

export default router;
