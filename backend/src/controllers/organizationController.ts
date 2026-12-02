import {Request,Response,NextFunction} from "express";
import{
    createOrganization as createOrganizationService,
    getAllOrganizations as getAllOrganizationsService,
    getOrganizationById as getOrganizationByIdService,
    updateOrganization as  updateOrganizationService
}from "../services/organizationService.js";
import Organization from "../models/Organization.js";

export const createOrganization = async (req: Request,res: Response,next: NextFunction) => {
  try {const organization = await createOrganizationService({...req.body,createdBy: res.locals.userId
    });
 return res.status(201).json({success: true,message: "Organization created successfully",organization});
  } catch (error) {next(error);
  }
};

export const getAllOrganizations = async (req: Request,res: Response,next: NextFunction) => {
  try { const organizations = await getAllOrganizationsService();

    return res.status(200).json({success: true,count: organizations.length,organizations});
  } catch (error) {next(error);
  }
};

export const getOrganizationById = async (req: Request,res: Response, next: NextFunction) => {
  try {
    const organization = await getOrganizationByIdService(
      String(req.params.id)
    );
    return res.status(200).json({success: true,organization
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrganization = async (
  req: Request,
  res: Response,
  next: NextFunction
) =>{
  try{const organization = await updateOrganizationService(
String(req.params.id),
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Organization updated successfully",
      organization
    });
  } catch (error) {
    next(error);
  }
};
export const getOrganizationSettings = async(
  req: Request,
  res: Response,
  next: NextFunction
) =>{
  try{const organization = await Organization.findById(req.params.id);

    if (!organization){return res.status(404).json({
          success: false,
          message: "Organization not found"
      });
    }

    return res.status(200).json({success: true,
      organization:{_id: organization._id,
        name: organization.name,
        industry: organization.industry,
        website: organization.website,
        reportingCurrency: organization.reportingCurrency,
        security: organization.security
      }
    });
  } catch (error){
    next(error);
  }
};

export const updateOrganizationSettings = async(req: Request,res: Response, next: NextFunction) => {
  try{
    const{
      name,
      industry,
      website,
      reportingCurrency,
      security
    } =req.body;

    const updates: Record<string, unknown> = {};

    if (name !== undefined) updates.name = name;
    if (industry !== undefined) updates.industry = industry;
    if (website !== undefined) updates.website = website;
    if (reportingCurrency !== undefined) {
      updates.reportingCurrency = reportingCurrency;
    }

    if (security !== undefined) {
      if (typeof security.mfaRequired !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Invalid MFA preference"
        });
      }
      if (![30, 60, 240].includes(security.sessionTimeoutMinutes)) {
        return res.status(400).json({success: false,message: "Invalid session timeout"});
      }
      updates["security.mfaRequired"] = security.mfaRequired;
      updates["security.sessionTimeoutMinutes"] =security.sessionTimeoutMinutes;
    }

    const organization = await Organization.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: "Organization not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Organization settings updated successfully",
      organization: {
        _id: organization._id,
        name: organization.name,
        industry: organization.industry,
        website: organization.website,
        reportingCurrency: organization.reportingCurrency,
        security: organization.security
      }
    });
  } catch (error){next(error);}
};
