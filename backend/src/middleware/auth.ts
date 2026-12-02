import type { Request, Response, NextFunction } from "express";
import type { IUser } from "../models/User.js";
import type { UserRole } from "../models/User.js";

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.user) {
    next();
    return;
  }
  res.status(401).json({ error: "Unauthorized" });
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const user = req.user as IUser | undefined;
  if (user?.role === "admin") {
    next();
    return;
  }
  res.status(403).json({ error: "Forbidden: admin only" });
}

export function requireRole(...allowedRoles: UserRole[]): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as IUser | undefined;
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const role = user.role ?? "user";
    if (allowedRoles.includes(role)) {
      next();
      return;
    }
    res.status(403).json({ error: `Forbidden: requires one of [${allowedRoles.join(", ")}]` });
  };
}
