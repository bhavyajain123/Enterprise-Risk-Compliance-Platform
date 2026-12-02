
import mongoose, { Schema } from "mongoose";

const organizationSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      minlength: 2,
      maxlength: 100
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    industry: {
      type: String,
      required: true,
      trim: true
    },
    website: {
      type: String,
      default: null,
      trim: true
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active"
    },
    reportingCurrency: {
      type: String,
      enum: ["USD", "INR", "EUR"],
      default: "USD"
    },
    security: {
      mfaRequired: {
        type: Boolean,
        default: false
      },
      sessionTimeoutMinutes: {
        type: Number,
        enum: [30, 60, 240],
        default: 30
      }
    }
  },
  { timestamps: true }
);

organizationSchema.index({ createdBy: 1 });
organizationSchema.index({ status: 1 });

const Organization = mongoose.model("Organization", organizationSchema);

export default Organization;
