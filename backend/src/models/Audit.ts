import mongoose from "mongoose";
const auditSchema= new mongoose.Schema({
    title:{type:String, required:true, trim:true},
    framework:{type:String, enum:["ISO 27001", "GDPR", "DPDP", "SOC 2"],required:true},
    scope:{type:String, required:true},
    auditor:{type:String, required:true},
    startDate:{type:Date, required:true},
    endDate:{type:Date, required:true},
    findings:{type:String, default:""},
    status:{type:String, enum:["planned", "in-progress", "completed", "cancelled"], default:"planned"},
    organization: {type: mongoose.Schema.Types.ObjectId,ref: "Organization",index: true},
    createdBy:{type:mongoose.Schema.Types.ObjectId, ref:"User",required:true}
},{timestamps:true}

);
const Audit= mongoose.model("Audit", auditSchema);
export default Audit;