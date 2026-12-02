import mongoose, {Schema} from "mongoose";
const fraudSchema= new Schema({

    organization:{type:Schema.Types.ObjectId, ref:"Organization", required:true, immutable:true},
    reportedBy:{type:Schema.Types.ObjectId, ref:"User", required:true, immutable:true},
    title: {type: String,required: true,trim: true,minlength: 3,maxlength: 150},
    description: {type: String,required: true,trim: true},
    category: {type: String,enum: ["financial","identity","data-theft","corruption","cyber","other"],required: true},
    severity: { type: String,enum: ["low", "medium", "high", "critical"],default: "medium"},
    status: {
      type: String,
      enum: ["reported", "investigating", "resolved", "dismissed"],
      default: "reported"
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    evidence: {
      type: [String],
      default: []
    },
    resolution: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

fraudSchema.index({ organization: 1, createdAt: -1 });
fraudSchema.index({ organization: 1, status: 1 });
fraudSchema.index({ organization: 1, severity: 1 });

const Fraud = mongoose.model("Fraud", fraudSchema);

export default Fraud;
