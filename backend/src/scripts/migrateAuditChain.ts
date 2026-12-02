
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import AuditLog from "../models/AuditLog.js";
import AuditChainState from "../models/AuditChainState.js";

const migrateAuditChain = async () => {
  let session: mongoose.ClientSession | undefined;

  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing");
    }

  
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully");

    
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const existingState = await AuditChainState
        .findById("audit-log-chain")
        .session(session!);

      if (existingState) {
        throw new Error("Chain state already exists. Migration stopped.");
      }

      const logs = await AuditLog.find({
        previousHash: { $exists: true },
        currentHash: { $exists: true }
      })
        .sort({ createdAt: 1, _id: 1 })
        .session(session!);

      if (logs.length === 0) {
        throw new Error("No hash-enabled logs found");
      }

     
      let expectedPreviousHash = "GENESIS";

      for (const log of logs) {
        if (log.previousHash !== expectedPreviousHash) {
          throw new Error(
            `Existing chain is broken at log ${log._id}`
          );
        }

        expectedPreviousHash = log.currentHash;
      }

     
      for (let index = 0; index < logs.length; index++) {
        const log = logs[index];

        await AuditLog.collection.updateOne(
          { _id: log._id },
          { $set: { sequence: index + 1 } },
          { session }
        );
      }


      await AuditChainState.create(
        [
          {
            _id: "audit-log-chain",
            lastSequence: logs.length,
            lastHash: logs[logs.length - 1].currentHash
          }
        ],
        { session }
      );

      console.log("Migration successful");
      console.log("Migrated records:", logs.length);
      console.log("Last sequence:", logs.length);
      console.log(
        "Latest hash:",
        logs[logs.length - 1].currentHash
      );
    });
  } catch (error) {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  } finally {
    if (session) {
      await session.endSession();
    }

    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  }
};

migrateAuditChain();
