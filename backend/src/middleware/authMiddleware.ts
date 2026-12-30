
import type {Request, Response, NextFunction} from "express";
import {firebaseAuth} from "../config/firebase.js";
import User from "../models/User.js";
import {joinActiveOrganizations} from "../services/organizationService.js";

const JOIN_CHECK_MS = 60 * 1000;
const lastJoinCheck = new Map<string, number>();

// Runs at most once a minute per user, so normal requests stay fast.
const ensureMemberships = async (userId: string) => {
  const now = Date.now();
  if (now - (lastJoinCheck.get(userId) ?? 0) < JOIN_CHECK_MS) return;

  await joinActiveOrganizations(userId);
  lastJoinCheck.set(userId, now);
};

export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Please login first"
    });
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication token is missing"
    });
  }

  try {
    const decoded = await firebaseAuth.verifyIdToken(token, true);

    const firebaseUid = decoded.uid;
    const email = decoded.email?.trim().toLowerCase();

    if (!email || !decoded.email_verified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email address first"
      });
    }

    let user = await User.findOne({ firebaseUid });

    if (!user) {
      user = await User.findOne({ email });

      if (user) {
        if (user.firebaseUid && user.firebaseUid !== firebaseUid) {
          return res.status(409).json({
            success: false,
            message: "This account is linked to another Firebase user"
          });
        }

        user.firebaseUid = firebaseUid;
        await user.save();
      } else {
        user = await User.create({
          name: decoded.name?.trim() || email.split("@")[0],
          email,
          firebaseUid,
          role: "employee"
        });
      }
    }



    res.locals.userId = user._id.toString();
    res.locals.userRole = user.role;

    await ensureMemberships(res.locals.userId);

    return next();
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      typeof error.code === "string" &&
      error.code.startsWith("auth/")
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid, expired or revoked Firebase token"
      });
    }

    console.error("Firebase authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed"
    });
  }
};
