
import mongoose, {Schema} from "mongoose";

const complianceControlSchema = new Schema(
  {
    framework: {
      type: Schema.Types.ObjectId,
      ref: "ComplianceFramework",
      required: true,
      index: true
    },

    controlId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    mandatory: {
      type: Boolean,
      default: true
    },

    guidance: {
      type: String,
      trim: true,
      default: ""
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

complianceControlSchema.index(
  { framework: 1, controlId: 1 },
  { unique: true }
);

const ComplianceControl = mongoose.model(
  "ComplianceControl",
  complianceControlSchema
);

export default ComplianceControl;
