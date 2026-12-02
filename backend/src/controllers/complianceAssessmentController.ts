
import {Request, Response, NextFunction} from "express";

import {createComplianceAssessment,
    getControlAssessmentHistory,

    getComplianceAssessmentById,
 attachComplianceAssessmentEvidence,
  removeComplianceAssessmentEvidence
} from "../services/complianceAssessmentService.js";

export const createAssessment = async (req: Request,res: Response,next: NextFunction) => {
  try {
    const assessment = await createComplianceAssessment(req.body,res.locals.userId,req);
    res.status(201).json({success: true, message: "Compliance assessment created successfully",assessment});
  } catch (error) {
    next(error);
  }
};

export const getAssessmentHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const assessments = await getControlAssessmentHistory(
      String(req.params.controlId),
      res.locals.userId
    );

    res.status(200).json({success: true,count: assessments.length,assessments});
  } catch (error) {
    next(error);
  }
};

export const getAssessmentById = async (req: Request,res: Response,next: NextFunction
) =>{
  try{
    const assessment = await getComplianceAssessmentById(
      String(req.params.id),
      res.locals.userId
    );
    res.status(200).json({success: true,assessment});
  } catch (error) {
    next(error);
  }
};
export const attachAssessmentEvidence = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const assessment = await attachComplianceAssessmentEvidence(
      String(req.params.id),
      req.body.documentId,
      res.locals.userId,
      req
    );

    res.status(200).json({success: true, message: "Evidence attached successfully",assessment});
  } catch (error) {
    next(error);
  }
};

export const removeAssessmentEvidence = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const assessment = await removeComplianceAssessmentEvidence(
      String(req.params.id),
      String(req.params.documentId),
      res.locals.userId,
      req
    );

    res.status(200).json({
      success: true,
      message: "Evidence removed successfully",
      assessment
    });
  } catch (error) {next(error);
    
  }
};