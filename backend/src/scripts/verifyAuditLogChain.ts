
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import { createHash } from "crypto";

import AuditLog from "../models/AuditLog.js";
import AuditChainState from "../models/AuditChainState.js";

const GENESIS_HASH = "GENESIS";

const verifyAuditLogChain = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is not configured");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully");

    const chainState = await AuditChainState.findById(
      "audit-log-chain"
    ).lean();

    if (!chainState) {
      throw new Error("Audit chain state not found");
    }

   
    const logs = await AuditLog.find({
      previousHash: { $exists: true },
      currentHash: { $exists: true }
    })
      .sort({ sequence: 1 })
      .lean();

    console.log(`Found ${logs.length} hash-enabled audit logs`);

    let expectedPreviousHash = GENESIS_HASH;
    let expectedSequence = 1;
    let isValid = true;

    
    for (const log of logs) {


      if (log.sequence !== expectedSequence) {
        console.log("\nSEQUENCE MISMATCH");
        console.log("Log ID:", log._id.toString());
        console.log("Expected sequence:", expectedSequence);
        console.log("Actual sequence:", log.sequence);

        isValid = false;
        break;
      }

      
      if (log.previousHash !== expectedPreviousHash) {
        console.log("\nPREVIOUS HASH MISMATCH");
        console.log("Log ID:", log._id.toString());
        console.log("Expected previous hash:", expectedPreviousHash);
        console.log("Actual previous hash:", log.previousHash);

        isValid = false;
        break;
      }

     
      const hashPayload = {
        user: log.user.toString(),
        action: log.action,
        module: log.module,
        resourceId: log.resourceId.toString(),
        resourceTitle: log.resourceTitle,
        description: log.description,
        changes: log.changes ?? {
          before: null,
          after: null
        },
        ipAddress: log.ipAddress ?? null,
        userAgent: log.userAgent ?? null,
        createdAt: log.createdAt.toISOString(),
        previousHash: log.previousHash
      };

      
      const calculatedHash = createHash("sha256")
        .update(JSON.stringify(hashPayload))
        .digest("hex");

    
      if (calculatedHash !== log.currentHash) {
        console.log("\nHASH MISMATCH - POSSIBLE TAMPERING");
        console.log("Log ID:", log._id.toString());
        console.log("Stored hash:", log.currentHash);
        console.log("Calculated hash:", calculatedHash);

        isValid = false;
        break;
      }

      console.log(
        `PASS: #${log.sequence} ${log.module} ${log.action} | ${log._id.toString()}`
      );

      expectedPreviousHash = log.currentHash;
      expectedSequence++;
    }

   
    if (isValid) {
      const verifiedCount = expectedSequence - 1;

      if (chainState.lastSequence !== verifiedCount) {
        console.log("\nCHAIN SEQUENCE STATE MISMATCH");
        console.log("Verified sequence:", verifiedCount);
        console.log("Stored last sequence:", chainState.lastSequence);

        isValid = false;
      }

      if (chainState.lastHash !== expectedPreviousHash) {
        console.log("\nCHAIN HEAD HASH MISMATCH");
        console.log("Verified last hash:", expectedPreviousHash);
        console.log("Stored last hash:", chainState.lastHash);

        isValid = false;
      }
    }

    
    if (isValid) {
      console.log("\nAUDIT LOG HASH CHAIN VERIFIED SUCCESSFULLY");
      console.log("Verified records:", logs.length);
      console.log("Last sequence:", chainState.lastSequence);
      console.log("Chain head matches database state: YES");
    } else {
      console.log("\nAUDIT LOG HASH CHAIN VERIFICATION FAILED");
      process.exitCode = 1;
    }

  } catch (error) {
    console.error("Verification error:", error);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
  }
};

verifyAuditLogChain();
