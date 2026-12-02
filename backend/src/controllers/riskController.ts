import type {Request, Response} from "express";
import {createRiskRecord,getRiskRecords,getRiskRecordById,updateRiskRecord,deleteRiskRecord,getRiskAssessmentData} from "../services/riskService.js";

export const createRisk = async (req: Request, res: Response) =>{
  const risk = await createRiskRecord({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      likelihood: req.body.likelihood,
      impact: req.body.impact,
      createdBy: res.locals.userId,
      organizationId: String(req.params.organizationId),
    },

  req
   );
  return res.status(201).json({success: true,message: "risk created successfully",risk});
};

export const getAllRisks = async (req: Request, res: Response) => {
  const result = await getRiskRecords( req.query,String(req.params.organizationId));
  return res.status(200).json({success: true,pagination: result.pagination,risks: result.risks});
};

export const getRiskById = async (req: Request, res: Response) => {
 const risk = await getRiskRecordById(
  String(req.params.id),
  String(req.params.organizationId)
);

 return res.status(200).json({
    success: true,
    risk
  });
};

export const updateRisk = async (req: Request, res: Response) => {
const { risk } = await updateRiskRecord(String(req.params.id),req.body,res.locals.userId,
  String(req.params.organizationId),
  req
);

  return res.status(200).json({
    success: true,
    message: "Risk updated successfully",
    risk
  });
};

export const deleteRisk =async(req: Request, res: Response) => {
await deleteRiskRecord(String(req.params.id),res.locals.userId,
  String(req.params.organizationId),
  req
);

  return res.status(200).json({success: true,message: "risk deleted successfully"});
};

export const getRiskAssessment = async (
  req: Request,
  res: Response
) => {
  const result = await getRiskAssessmentData(
  String(req.params.organizationId)
);

  return res.status(200).json({
    success: true,
    ...result
  });
};