
import mongoose from "mongoose";
const auditLogSchema = new mongoose.Schema(
  {user:{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true
    },
    organization:{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      default: null,
      index: true,
      immutable: true
    },

    
    hashVersion: {
      type: Number,
      enum: [1, 2],
      default: 1,
      required: true,
      immutable: true
    },

    action: {
      type: String,
      enum: ["CREATE", "UPDATE", "DELETE", "DOWNLOAD"],
      required: true,
      immutable: true
    },

    module: {
      type: String,
      enum: [
        "RISK",
        "COMPLIANCE",
        "AUDIT",
        "AUDIT_FINDING",
        "DOCUMENT",
        "FRAUD",
        "INCIDENT"
      ],
      required: true,
      index: true,
      immutable: true
    },

    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      immutable: true
    },

    resourceTitle: {
      type: String,
      required: true,
      trim: true,
      immutable: true
    },

    description: {
      type: String,
      required: true,
      immutable: true
    },

    changes: {
      before: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
        immutable: true
      },
      after: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
        immutable: true
      }
    },

    ipAddress: {
      type: String,
      default: null,
      immutable: true
    },

    userAgent: {
      type: String,
      default: null,
      immutable: true
    },

    sequence: {
      type: Number,
      required: true,
      immutable: true
    },

    previousHash: {
      type: String,
      required: true,
      immutable: true
    },

    currentHash: {
      type: String,
      required: true,
      immutable: true,
      unique: true
    }
  },
  {
    timestamps: true,
    strict: true
  }
);

const blockModification = function () {
  throw new Error(
    "Audit logs are immutable and cannot be modified"
  );
};

auditLogSchema.pre("updateOne", blockModification);
auditLogSchema.pre("updateMany", blockModification);
auditLogSchema.pre("findOneAndUpdate", blockModification);
auditLogSchema.pre("replaceOne", blockModification);
auditLogSchema.pre("findOneAndReplace", blockModification);

auditLogSchema.pre("deleteOne", blockModification);
auditLogSchema.pre("deleteMany", blockModification);
auditLogSchema.pre("findOneAndDelete", blockModification);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ module: 1, action: 1 });

auditLogSchema.index({
  organization: 1,
  createdAt: -1
});

auditLogSchema.index(
  { sequence: 1 },
  {
    unique: true,
    partialFilterExpression: {
      sequence: { $type: "number" }
    }
  }
);

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;
