
import type {Request, Response, NextFunction} from "express";

import {
createFraud as createFraudService,
    getFrauds as getFraudsService,
   getFraudById as getFraudByIdService,
   updateFraud as updateFraudService,
deleteFraud as deleteFraudService
} from "../services/fraud.service.js";

const getOrganizationId = (req: Request) =>String(req.params.organizationId);

export const createFraud = async(req: Request,res: Response, next: NextFunction) => {
  try {
    const fraud = await createFraudService(getOrganizationId(req),res.locals.userId,req.body,req );

    return res.status(201).json({success: true,message: "Fraud report created successfully",fraud
    });
  }catch (error){
    next(error);
  }
};

export const getAllFrauds = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getFraudsService(
      getOrganizationId(req),
      {
          search: req.query.search ?String(req.query.search) : undefined,
         status: req.query.status ?String(req.query.status) : undefined,
      severity: req.query.severity ?String(req.query.severity) : undefined,
         category: req.query.category ?String(req.query.category) : undefined,
        page: req.query.page ? String(req.query.page) : undefined,
         limit: req.query.limit ? String(req.query.limit) : undefined
      }
    );

    return res.status(200).json({
      success: true,
      ...result
    });
  }catch (error) {
    next(error);
  }
};

export const getFraud = async (req: Request,res: Response,next: NextFunction) =>{
  try {const fraud = await getFraudByIdService(
      getOrganizationId(req),
      String(req.params.fraudId)
    );

    return res.status(200).json({success: true,fraud});
  } catch (error){
    next(error);
  }
};

export const updateFraud = async(
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const fraud = await updateFraudService(getOrganizationId(req),String(req.params.fraudId),
      res.locals.userId,
      req.body,
      req
    );

    return res.status(200).json({success: true,message: "Fraud report updated successfully",fraud});
  } catch (error){
    next(error);
  }
};

export const deleteFraud = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await deleteFraudService(
      getOrganizationId(req),
      String(req.params.fraudId),
      res.locals.userId,
      req
    );

    return res.status(200).json({
      success: true,
      message: "Fraud report deleted successfully"
    });
  } catch (error) {
    next(error);
  }
};
