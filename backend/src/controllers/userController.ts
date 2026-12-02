
import {Request, Response, NextFunction} from "express";
import {addOrganizationMember as addMemberService,getOrganizationMembers as getMembersService,getOrganizationMemberById as getMemberByIdService,updateOrganizationMember as updateMemberService,removeOrganizationMember as removeMemberService} from "../services/userService.js";

export const addOrganizationMember = async (req: Request,res: Response,next: NextFunction) => {
  try {const member = await addMemberService(req.body,res.locals.userId);

    return res.status(201).json({success: true,message: "Organization member added successfully",member});
  } catch (error) {next(error);}
};

export const getOrganizationMembers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const members = await getMembersService(
      String(req.params.organizationId),
      res.locals.userId
    );

    return res.status(200).json({success: true,count: members.length, members});
  } catch (error) {next(error);}
};


export const getOrganizationMemberById = async (req: Request, res: Response,next: NextFunction) => {
  try {
    const member = await getMemberByIdService(
      String(req.params.organizationId),
      String(req.params.memberId),
      res.locals.userId
    );

    return res.status(200).json({success: true,member });
  } catch (error) {next(error);}
};


export const updateOrganizationMember = async (req: Request,res: Response,next: NextFunction) => {
  try {
    const member = await updateMemberService(
      String(req.params.organizationId),
      String(req.params.memberId),
      req.body,
      res.locals.userId
    );

    return res.status(200).json({
      success: true,
      message: "Organization member updated successfully",
      member
    });
  } catch (error) { next(error);
}
};


export const removeOrganizationMember = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await removeMemberService(
      String(req.params.organizationId),
      String(req.params.memberId),
      res.locals.userId
    );

    return res.status(200).json({
      success: true,
      message: "Organization member removed successfully"
    });
  } catch (error) {
    next(error);
  }
};
