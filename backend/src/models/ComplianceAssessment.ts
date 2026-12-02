
import mongoose, {Schema} from "mongoose";

const complianceAssessmentSchema = new Schema(
  {
    organization: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true
    },

    framework: {
      type: Schema.Types.ObjectId,
      ref: "ComplianceFramework",
      required: true
    },

    control: {
      type: Schema.Types.ObjectId,
      ref: "ComplianceControl",
      required: true
    },

    controlSnapshot: {
      controlId: {
        type: String,
        required: true
      },
      title: {
        type: String,
        required: true
      },
      category: {
        type: String,
        required: true
      }
    },

    status: {
      type: String,
      enum: [
        "compliant",
        "non-compliant",
        "partially-compliant"
      ],
      required: true
    },

    assessmentDate: {
      type: Date,
      default: Date.now,
      required: true
    },

    dueDate: {
      type: Date
    },

    remarks: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },

    recommendations: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000
    },

    assessedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    evidence: [
      {
        document: {
          type: Schema.Types.ObjectId,
          ref: "Document",
          required: true
        },

        attachedBy: {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true
        },

        attachedAt: {
          type: Date,
          default: Date.now
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

complianceAssessmentSchema.index({
  organization: 1,
  control: 1,
  assessmentDate: -1
});

complianceAssessmentSchema.index({
  organization: 1,
  status: 1,
  assessmentDate: -1
});

complianceAssessmentSchema.index({
  framework: 1,
  status: 1
});

const ComplianceAssessment = mongoose.model(
  "ComplianceAssessment",
  complianceAssessmentSchema
);

export default ComplianceAssessment;
