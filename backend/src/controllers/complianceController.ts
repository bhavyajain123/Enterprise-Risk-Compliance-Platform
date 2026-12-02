
import type {Request, Response, NextFunction} from "express";

import {createComplianceRecord,
    getComplianceRecords,
getComplianceRecordById,
    updateComplianceRecord,

  deleteComplianceRecord
} from "../services/complianceService.js";

export const createCompliance = async (req: Request, res: Response,next: NextFunction) => {
  try{
    const{
      title,
      framework,
      category,
      description,
      control,
      status,
      dueDate
    } =req.body;

    if (!title || !framework || !category || !description || !control) {
      return res.status(400).json({success: false, message: "Please fill all required fields"});
    }
    const compliance = await createComplianceRecord({title,framework,
         category,
    description,
       control,
      status,
      dueDate,
      createdBy: res.locals.userId,
      organizationId: String(req.params.organizationId)
    }, req);

    return res.status(201).json({success: true,
      message: "Compliance created successfully",
      compliance
    });
  } catch (error) {return next(error);}
};

export const getAllCompliance = async (req: Request,res: Response,next: NextFunction) => {
  try {
    const result = await getComplianceRecords({
       search:req.query.search ? String(req.query.search):undefined,
       framework:req.query.framework ? String(req.query.framework):undefined,
      category:req.query.category ? String(req.query.category):undefined,
      status: req.query.status ? String(req.query.status):undefined,
      page: req.query.page ? String(req.query.page):undefined,
      limit: req.query.limit ? String(req.query.limit):undefined
    }, String(req.params.organizationId));
    return res.status(200).json({success: true,
      pagination: result.pagination,
      compliance: result.compliance
    });
  } catch (error) {return next(error);
  }
};

export const getComplianceById = async(
  req:Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const compliance = await getComplianceRecordById(
      String(req.params.id),
      String(req.params.organizationId)
    );
    if (!compliance){
      return res.status(404).json({success: false,message: "Compliance record not found"});
    }
    return res.status(200).json({
      success: true,
      compliance
    });
  } catch (error) {
    return next(error);
  }
};

export const updateCompliance = async (
  req:Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const compliance = await updateComplianceRecord(String(req.params.id),req.body,
      String(req.params.organizationId),
      res.locals.userId,
      req
    );

    return res.status(200).json({success: true,message: "Compliance updated successfully",compliance});
  } catch (error) {
    return next(error);
  }
};

export const deleteCompliance = async(
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await deleteComplianceRecord(
      String(req.params.id),
      String(req.params.organizationId),
      res.locals.userId,
      req
    );

    return res.status(200).json({
      success: true,
      message: "Compliance deleted successfully"
    });
  } catch (error) {
    return next(error);
  }
};
