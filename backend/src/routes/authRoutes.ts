
import express from "express";
import {
  registerUser,
  getMyProfile
} from "../controllers/authController.js";

import {protect} from "../middleware/authMiddleware.js";

const router = express.Router();


router.post("/register", protect, registerUser);


router.get("/me", protect, getMyProfile);

export default router;
