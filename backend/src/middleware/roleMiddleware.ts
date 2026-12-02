
import { Request, Response, NextFunction } from "express";

type UserRole = "admin" | "manager" | "employee";

export const allowRoles = (...roles: UserRole[]) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {

    const userRole = res.locals.userRole as UserRole | undefined;

    if (!userRole) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource"
      });
    }

    next();
  };
};
