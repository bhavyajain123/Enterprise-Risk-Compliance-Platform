
import express from "express";

import {protect} from "../middleware/authMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {requireDocumentUploadAccess} from "../middleware/documentAccessMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import {
  uploadDocument,
  getOrganizationDocuments,
  getDocumentById,
  updateDocument,
  downloadDocument,
  deleteDocument,
  queryKnowledgeBase
} from "../controllers/documentController.js";
import {updateDocumentSchema} from "../validations/documentValidation.js";
const router = express.Router();

router.use(protect);

router.post("/organizations/:organizationId/upload",requireDocumentUploadAccess,upload.single("file"), uploadDocument);
router.get("/organizations/:organizationId",getOrganizationDocuments);
router.get("/:documentId/download",downloadDocument);
router.get("/:documentId",getDocumentById);
router.post(
  "/organizations/:organizationId/rag/query",
  queryKnowledgeBase
);
router.put("/:documentId",validateRequest(updateDocumentSchema),updateDocument);
router.delete("/:documentId",deleteDocument);

export default router;
