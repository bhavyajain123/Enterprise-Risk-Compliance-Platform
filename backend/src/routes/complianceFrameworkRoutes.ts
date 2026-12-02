import express from "express";
import {protect} from "../middleware/authMiddleware.js";
import {validateRequest} from "../middleware/validateRequest.js";
import {createComplianceFrameworkSchema} from "../validations/complianceFrameworkValidation.js";
import {createComplianceFramework,getAllComplianceFrameworks, getComplianceFramework} from "../controllers/complianceFrameworkController.js";
const router = express.Router();
router.use(protect);
router.post("/",validateRequest(createComplianceFrameworkSchema),createComplianceFramework);


router.get("/organizations/:organizationId", getAllComplianceFrameworks);

router.get( "/:id", getComplianceFramework);

export default router;
