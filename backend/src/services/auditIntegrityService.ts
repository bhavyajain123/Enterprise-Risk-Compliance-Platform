
import {createHash} from "crypto";

import AuditLog from "../models/AuditLog.js";
import AuditChainState from "../models/AuditChainState.js";

const GENESIS_HASH = "GENESIS";
interface IntegrityResult{
  valid: boolean;
  totalRecords: number;
  chainedRecords: number;
  unchainedRecords: number;
  verifiedRecords: number;
  lastSequence: number;
  chainHeadMatches: boolean;
  errors: string[];
  message: string;
}

export const verifyAuditIntegrity =
  async (): Promise<IntegrityResult> =>{
    const errors: string[] = [];

    const chainState = await AuditChainState.findById(
      "audit-log-chain"
    ).lean();

    const totalRecords = await AuditLog.countDocuments();

    if (!chainState) {
      return {
        valid: false,
        totalRecords,
        chainedRecords: 0,
        unchainedRecords: totalRecords,
        verifiedRecords: 0,
        lastSequence: 0,
        chainHeadMatches: false,
        errors: ["Audit chain state not found"],
        message: "Audit chain state could not be found."
      };
    }

    const logs = await AuditLog.find({
      previousHash: { $exists: true },
      currentHash: { $exists: true }
    })
      .sort({ sequence: 1 })
      .lean();

    const chainedRecords = logs.length;
    const unchainedRecords = totalRecords - chainedRecords;

    let expectedPreviousHash = GENESIS_HASH;
    let expectedSequence = 1;
    let verifiedRecords = 0;

    for (const log of logs) {
      if (log.sequence !== expectedSequence) {
        errors.push(
          `Sequence mismatch at log ${log._id}: expected ${expectedSequence}, found ${log.sequence}`
        );
        break;
      }

      if (log.previousHash !== expectedPreviousHash) {
        errors.push(
          `Previous hash mismatch at sequence ${log.sequence}`
        );
        break;
      }

      const hashVersion = log.hashVersion ?? 1;

      const basePayload = {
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

      let hashPayload;

      if (hashVersion === 1) {
        hashPayload = basePayload;
      } else if (hashVersion === 2) {
        if (!log.organization) {
          errors.push(
            `Organization missing for Version 2 audit log at sequence ${log.sequence}`
          );
          break;
        }

        hashPayload = {
          ...basePayload,
          hashVersion: 2,
          organization: log.organization.toString()
        };
      } else {
        errors.push(
          `Unsupported hash version ${hashVersion} at sequence ${log.sequence}`
        );
        break;
      }

      const calculatedHash = createHash("sha256")
        .update(JSON.stringify(hashPayload))
        .digest("hex");

      if (calculatedHash !== log.currentHash) {
        errors.push(
          `Hash mismatch at sequence ${log.sequence}`
        );
        break;
      }

      expectedPreviousHash = log.currentHash;
      expectedSequence++;
      verifiedRecords++;
    }

    const chainHeadMatches =
      chainState.lastSequence === verifiedRecords &&
      chainState.lastHash === expectedPreviousHash;

    if (chainState.lastSequence !== verifiedRecords) {
      errors.push(
        `Chain sequence state mismatch: expected ${verifiedRecords}, stored ${chainState.lastSequence}`
      );
    }

    if (chainState.lastHash !== expectedPreviousHash) {
      errors.push(
        "Chain head hash does not match the stored chain state"
      );
    }

    const valid = errors.length === 0 && chainHeadMatches;

    return {
      valid,
      totalRecords,
      chainedRecords,
      unchainedRecords,
      verifiedRecords,
      lastSequence: chainState.lastSequence,
      chainHeadMatches,
      errors,
      message: valid
        ? unchainedRecords > 0
          ? "Hash-chain integrity is valid. Some legacy records are not part of the hash chain."
          : "All audit records passed hash-chain verification."
        : "Audit chain integrity verification failed."
    };
  };
