
import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
      required: true
    },

    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      required: true
    },

    status: {
      type: String,
      enum: ["open", "investigating", "resolved", "closed"],
      default: "open",
      required: true
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true
    },

    resolutionNotes: {
      type: String,
      trim: true,
      default: ""
    },

    resolvedAt: {
      type: Date,
      default: null
    },

    closedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);


incidentSchema.index({ organization: 1, createdAt: -1 });

incidentSchema.index({ organization: 1, status: 1 });


incidentSchema.index({ organization: 1, severity: 1 });


incidentSchema.index({ organization: 1, assignedTo: 1 });


incidentSchema.index({ organization: 1, priority: 1 });

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;
