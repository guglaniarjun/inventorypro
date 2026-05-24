import type { Request, Response, NextFunction } from "express";

export interface SessionUser {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
  tenantId: number | null;
  departmentId: number | null;
}

declare module "express-session" {
  interface SessionData {
    user?: SessionUser;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!roles.includes(req.session.user.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}

export function isPlatformAdmin(user: SessionUser): boolean {
  return user.role === "platform_super_admin";
}

export function isTenantAdmin(user: SessionUser): boolean {
  return ["tenant_super_admin", "admin"].includes(user.role);
}
