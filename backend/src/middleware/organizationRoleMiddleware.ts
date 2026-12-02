
import type { Request, Response, NextFunction } from "express";

type OrganizationRole =
  | "owner"
  | "admin"
  | "manager"
  | "employee";

export const allowOrganizationRoles = (
  ...roles: OrganizationRole[]
) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const globalRole = res.locals.userRole as string | undefined;
    const organizationRole = res.locals.organizationRole as
      | OrganizationRole
      | undefined;

    if (!globalRole) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

   
    if (globalRole === "admin") {
      return next();
    }

    if (!organizationRole) {
      return res.status(403).json({
        success: false,
        message: "Organization membership required"
      });
    }

    if (!roles.includes(organizationRole)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission for this organization action"
      });
    }

    return next();
  };
};
