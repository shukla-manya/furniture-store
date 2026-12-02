import { type Request, type Response } from "express";
import { getBackendUrl } from "../config/env.js";

export function uploadImage(req: Request, res: Response): void {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "No image file provided. Use field name 'image'." });
    return;
  }
  const baseUrl = getBackendUrl();
  const url = `${baseUrl}/uploads/${file.filename}`;
  res.json({ url, filename: file.filename });
}
