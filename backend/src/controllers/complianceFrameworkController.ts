import type { Request, Response, NextFunction } from "express";
import {createComplianceFramework as createFramework,getOrganizationFrameworks,getComplianceFrameworkById} from "../services/complianceFrameworkService.js";

export const createComplianceFramework = async (req: Request,res: Response,next: NextFunction) => {
  try {const framework = await createFramework(
  req.body,
  res.locals.userId,
  req
);
    res.status(201).json({success: true,message: "Compliance framework created successfully",framework});
  } catch (error){
    next(error);
  }
};

export const getAllComplianceFrameworks = async(req: Request,res: Response,next: NextFunction) => {
  try {
    const {organizationId} = req.params;  
    const frameworks = await getOrganizationFrameworks(
  String(organizationId),
  res.locals.userId
);

  res.status(200).json({success: true,count: frameworks.length, frameworks});
  } catch (error){
    next(error);
  }
};

export const getComplianceFramework = async (req: Request,res: Response,next: NextFunction) => {
  try {
    const framework = await getComplianceFrameworkById(
      String(req.params.id),
      res.locals.userId);

    res.status(200).json({
      success: true,
      framework
    });
  } catch (error) {
    next(error);
  }
};