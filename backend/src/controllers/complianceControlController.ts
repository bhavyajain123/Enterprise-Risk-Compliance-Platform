
import type {Request, Response, NextFunction} from "express";

import {createComplianceControl as createControl,
  getFrameworkControls,
getComplianceControlById,
   updateComplianceControl as updateControl,
    deleteComplianceControl as deleteControl
}from "../services/complianceControlService.js";

export const createComplianceControl = async (req: Request,res: Response,next: NextFunction) => {
try {const control = await createControl(req.body,res.locals.userId, req);

    res.status(201).json({success: true,message: "Compliance control created successfully", control});
  } catch (error) {
    next(error);
  }
};

export const getAllFrameworkControls = async(
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try { const controls = await getFrameworkControls(String(req.params.frameworkId),
      res.locals.userId
    );

    res.status(200).json({success: true,count: controls.length,controls});
  } catch (error) {
    next(error);
  }
};

export const getComplianceControl = async(
  req: Request,
  res: Response,
  next: NextFunction
) =>{
  try{
    const control = await getComplianceControlById(String(req.params.id),res.locals.userId);

    res.status(200).json({success: true,control});
  } catch (error) {
    next(error);
  }
};

export const updateComplianceControl = async(req: Request,res: Response,next: NextFunction) => {
  try {
const control = await updateControl(
  String(req.params.id),
  req.body,
  res.locals.userId,
  req
);

    res.status(200).json({success: true,message: "Compliance control updated successfully",control});
  } catch (error) {
    next(error);
  }
};

export const deleteComplianceControl = async (
  req: Request,
  res: Response,
  next: NextFunction
) =>{
  try{await deleteControl(
String(req.params.id),
     res.locals.userId,

  req
);

   res.status(200).json({success: true,message: "Compliance control deleted successfully"});
  } catch (error) {next(error);
  }
};
