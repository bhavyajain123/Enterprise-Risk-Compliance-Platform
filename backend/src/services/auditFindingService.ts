
import mongoose from "mongoose";
import type {Request} from "express";
import {appendAuditLogInTransaction} from "../utils/createAuditLog.js";
import AuditFinding from "../models/AuditFinding.js";
import Audit from "../models/Audit.js";
import redis from "../config/redis.js";
import Document from "../models/Document.js";

type FindingData = {
  audit: string;
  title: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  evidence?: string;
  correctiveAction: string;
  assignedTo: string;
  dueDate: string | Date;
  createdBy: string;
};

type FindingFilters ={
  organizationId: string;
  search?: string;
  severity?: string;
  status?: string;
  audit?: string;
  page?: string;
  limit?: string;
};

export const checkAuditExists = async (auditId: string,organizationId: string) => {
  return Audit.exists({_id: auditId,organization: organizationId});
};

export const createFindingRecord = async (
  data: FindingData,
  req: Request
) =>{const session = await mongoose.startSession();

  try{
    const finding = await session.withTransaction(async () => {
      const auditExists = await Audit.exists({ _id: data.audit,
        organization: String(req.params.organizationId)
      }).session(session);

      if (!auditExists) {
        throw new Error("Audit not found in this organization");
      }

      const [createdFinding] = await AuditFinding.create([data], { session });

      await appendAuditLogInTransaction(
{
  userId: data.createdBy,
  organizationId: String(req.params.organizationId),
  action: "CREATE",
  module: "AUDIT_FINDING",
  resourceId: createdFinding._id.toString(),
  resourceTitle: createdFinding.title,
  description: `Created a new audit finding: ${createdFinding.title}`,
  after: createdFinding.toObject() as Record<string, unknown>,
  req
},
        session
      );

      return createdFinding;
    });
    if (finding) {
  try {
    await redis.del(`dashboard:summary:${String(req.params.organizationId)}`
    );
  } catch (error){
    console.error("Finding dashboard cache invalidation failed:", error);
  }
}

    return finding ?? null;
  } finally {
    await session.endSession();
  }
};
export const getFindingRecords = async (filters: FindingFilters) => {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));

  const auditIds = await Audit.distinct("_id", {
    organization: filters.organizationId
  });
  const auditIdStrings = auditIds.map((id) => String(id));

  const query: Record<string, unknown> = {
    audit: {$in: auditIds}
  };

if (filters.audit){
  query.audit = auditIdStrings.includes(filters.audit)
    ? filters.audit
    : { $in: [] };
}
  if (filters.search){
    const search = filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    query.$or =[
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } }
    ];
  }

  if (filters.severity) query.severity = filters.severity;
  if (filters.status) query.status = filters.status;

const [findings, totalRecords] = await Promise.all([
  AuditFinding.find(query)
    .populate("audit", "title framework")
    .populate("createdBy", "name email")
    .populate(
      "evidenceDocuments",
      "originalName category size mimeType createdAt"
    )
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit),

  AuditFinding.countDocuments(query)
]);
  const totalPages = Math.ceil(totalRecords / limit);

  return{findings,pagination: {
      totalRecords,
      currentPage: page,
      pageSize: limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    }
  };
};

export const getFindingRecordById = async (
  id: string,
  organizationId: string
) => {
  const finding = await AuditFinding.findById(id)
    .populate("audit", "title framework")
    .populate("createdBy", "name email")
    .populate(
      "evidenceDocuments",
      "originalName category size mimeType createdAt"
    );

  if (!finding) return null;

  const auditId =
    typeof finding.audit === "object" && finding.audit !== null
      ? finding.audit._id
      : finding.audit;

  const auditExists = await Audit.exists({
    _id: auditId,
    organization: organizationId
  });

  if (!auditExists) return null;

  return finding;
};

export const updateFindingRecord = async (
  id: string,
  updates: Record<string, unknown>,
  userId: string,
  organizationId: string,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    const finding = await session.withTransaction(async () => {
      const existingFinding = await AuditFinding.findById(id).session(session);

      if (!existingFinding) return null;

      const auditExists = await Audit.exists({
        _id: existingFinding.audit,
        organization: organizationId
      }).session(session);

      if (!auditExists) return null;

      if (updates.audit !== undefined) {
        const newAuditExists = await Audit.exists({
          _id: updates.audit,
          organization: organizationId
        }).session(session);

        if (!newAuditExists) return null;
      }

      const before = existingFinding.toObject();

      Object.assign(existingFinding, updates);
      await existingFinding.save({ session });

      await appendAuditLogInTransaction(
       {
  userId,
  organizationId,
  action: "UPDATE",
  module: "AUDIT_FINDING",
  resourceId: existingFinding._id.toString(),
  resourceTitle: existingFinding.title,
  description: `Updated audit finding: ${existingFinding.title}`,
  before: before as Record<string, unknown>,
  after: existingFinding.toObject() as Record<string, unknown>,
  req
},
        session
      );

      return existingFinding;
    });

    if (finding) {
  try {
    await redis.del(`dashboard:summary:${organizationId}`);
  } catch (error) {
    console.error("Finding dashboard cache invalidation failed:", error);
  }
}
    

    return finding ?? null;
  } finally {
    await session.endSession();
  }
};

export const deleteFindingRecord = async (
  id: string,
  userId: string,
  organizationId: string,
  req: Request
) => {
  const session = await mongoose.startSession();

  try {
    const finding = await session.withTransaction(async () => {
      const existingFinding = await AuditFinding.findById(id).session(session);

      if (!existingFinding) return null;

      const auditExists = await Audit.exists({
        _id: existingFinding.audit,
        organization: organizationId
      }).session(session);

      if (!auditExists) return null;

      const before = existingFinding.toObject();

      await existingFinding.deleteOne({ session });

      await appendAuditLogInTransaction(
       {
  userId,
  organizationId,
  action: "DELETE",
  module: "AUDIT_FINDING",
  resourceId: existingFinding._id.toString(),
  resourceTitle: existingFinding.title,
  description: `Deleted audit finding: ${existingFinding.title}`,
  before: before as Record<string, unknown>,
  req
},
        session
      );

      return existingFinding;
    });
    if (finding) {
  try {
    await redis.del(`dashboard:summary:${organizationId}`);
  } catch (error) {
    console.error("Finding dashboard cache invalidation failed:", error);
  }
}

    return finding ?? null;
  } finally {
    await session.endSession();
  }
};
export const attachEvidenceDocument = async (
  findingId: string,
  documentId: string,
  userId: string,
  organizationId: string,
  req: Request
) => {
  if (
    !mongoose.Types.ObjectId.isValid(findingId) ||
    !mongoose.Types.ObjectId.isValid(documentId)
  ) {
    throw new Error("Invalid finding or document ID");
  }

  const session = await mongoose.startSession();

  try {
    const finding = await session.withTransaction(async () => {
      const existingFinding = await AuditFinding.findById(findingId).session(session);

      if (!existingFinding) {
        throw new Error("Audit finding not found");
      }

      const auditExists = await Audit.exists({
        _id: existingFinding.audit,
        organization: organizationId,
      }).session(session);

      if (!auditExists) {
        throw new Error("Finding not found in this organization");
      }

const document = await Document.findOne({
  _id: documentId,
  organization: organizationId,
}).session(session);

if (!document) {
  throw new Error("Document not found in this organization");
}

      const alreadyAttached = existingFinding.evidenceDocuments.some(
        (id: mongoose.Types.ObjectId) => id.toString() === documentId
      );

      if (alreadyAttached) {
        throw new Error("Document is already attached");
      }

      const before = existingFinding.toObject();

      existingFinding.evidenceDocuments.push(
        new mongoose.Types.ObjectId(documentId)
      );

      await existingFinding.save({ session });

await appendAuditLogInTransaction(
 {
  userId,
  organizationId,
  action: "UPDATE",
  module: "AUDIT_FINDING",
  resourceId: existingFinding._id.toString(),
  resourceTitle: existingFinding.title,
  description: `Attached evidence document: ${document.originalName}`,
  before: before as Record<string, unknown>,
  after: {
    eventType: "EVIDENCE_ATTACHED",
    documentId: document.id,
    documentName: document.originalName,
    finding: existingFinding.toObject()
  },
  req
},
  session
);

      return existingFinding;
    });

    if (finding) {
      try {
        await redis.del(`dashboard:summary:${organizationId}`);
      } catch (error) {
        console.error("Finding dashboard cache invalidation failed:", error);
      }
    }

    return finding ?? null;
  } finally {
    await session.endSession();
  }
};

export const detachEvidenceDocument = async (
  findingId: string,
  documentId: string,
  userId: string,
  organizationId: string,
  req: Request
) => {
  if (
    !mongoose.Types.ObjectId.isValid(findingId) ||
    !mongoose.Types.ObjectId.isValid(documentId)
  ) {
    throw new Error("Invalid finding or document ID");
  }

  const session = await mongoose.startSession();

  try {
    const finding = await session.withTransaction(async () => {
      const existingFinding = await AuditFinding.findById(findingId).session(session);

      if (!existingFinding) {
        throw new Error("Audit finding not found");
      }

      const auditExists = await Audit.exists({
        _id: existingFinding.audit,
        organization: organizationId,
      }).session(session);

      if (!auditExists) {
        throw new Error("Finding not found in this organization");
      }

      const documentExists = await Document.exists({
        _id: documentId,
        organization: organizationId,
      }).session(session);

      if (!documentExists) {
        throw new Error("Document not found in this organization");
      }

      const isAttached = existingFinding.evidenceDocuments.some(
        (id: mongoose.Types.ObjectId) => id.toString() === documentId
      );

      if (!isAttached) {
        throw new Error("Document is not attached to this finding");
      }

      const before = existingFinding.toObject();

      existingFinding.evidenceDocuments =
        existingFinding.evidenceDocuments.filter(
          (id: mongoose.Types.ObjectId) => id.toString() !== documentId
        ) as typeof existingFinding.evidenceDocuments;

      await existingFinding.save({ session });

      await appendAuditLogInTransaction(
        {
  userId,
  organizationId,
  action: "UPDATE",
  module: "AUDIT_FINDING",
  resourceId: existingFinding._id.toString(),
  resourceTitle: existingFinding.title,
  description: `Detached evidence document ${documentId} from finding: ${existingFinding.title}`,
  before: before as Record<string, unknown>,
  after: existingFinding.toObject() as Record<string, unknown>,
  req
},
        session
      );

      return existingFinding;
    });

    if (finding) {
      try {
        await redis.del(`dashboard:summary:${organizationId}`);
      } catch (error) {
        console.error("Finding dashboard cache invalidation failed:", error);
      }
    }

    return finding ?? null;
  } finally {
    await session.endSession();
  }
};