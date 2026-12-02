
import type {Request, Response} from "express";

import {createIncidentRecord,
   getIncidentRecords,
    getIncidentRecordById,
   updateIncidentRecord,
   assignIncidentRecord,
updateIncidentStatus,
  deleteIncidentRecord
} from "../services/incidentService.js";

export const createIncident = async (req: Request, res: Response) => {
  const incident = await createIncidentRecord(
    {
      title:req.body.title,
      description:req.body.description,
    category:req.body.category,
       severity:req.body.severity,
       priority:req.body.priority,
        createdBy:res.locals.userId,
      organizationId: String(req.params.organizationId)
    },
    req
  );

  return res.status(201).json({success: true,message: "Incident created successfully",incident});
};

export const getAllIncidents = async (req: Request, res: Response) =>{
  const result = await getIncidentRecords(req.query,String(req.params.organizationId));

  return res.status(200).json({
    success: true,
    pagination: result.pagination,
    incidents: result.incidents
  });

};

export const getIncidentById = async (req: Request, res: Response) => {
  const incident = await getIncidentRecordById(String(req.params.id),String(req.params.organizationId));

  return res.status(200).json({
    success: true,
    incident
  });
};

export const updateIncident = async (req: Request, res: Response) => {
  const { incident } = await updateIncidentRecord(
    String(req.params.id),
    req.body,
    res.locals.userId,
    String(req.params.organizationId),
    req
  );



  return res.status(200).json({
      success: true,
   message: "Incident updated successfully",
    incident
  });
};

export const assignIncident = async (req: Request, res: Response) => {
  const incident = await assignIncidentRecord(
    String(req.params.id),
    req.body.assignedTo,
    res.locals.userId,
    String(req.params.organizationId),
    req
  );

  return res.status(200).json({
    success: true,
    message: "Incident assigned successfully",
    incident
  });
};

export const changeIncidentStatus = async (req: Request, res: Response) => {
  const incident = await updateIncidentStatus(
    String(req.params.id),
    req.body,
    res.locals.userId,
    String(req.params.organizationId),
    req
  );

  return res.status(200).json({
    success: true,
    message: "Incident status updated successfully",
    incident
  });
};
export const deleteIncident = async (req: Request, res: Response) =>{
  await deleteIncidentRecord(String(req.params.id),res.locals.userId,
    String(req.params.organizationId),
    req
  );
  return res.status(200).json ({
    success: true,
    message: "Incident deleted successfully"
  });
};
