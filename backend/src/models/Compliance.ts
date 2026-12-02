import mongoose from "mongoose";
const compilanceSchema= new mongoose.Schema({
    title:{type:String, required:true, trim:true},
    framework:{type:String, enum:["ISO 27001", "GDPR", "DPDP", "SOC 2"],required:true},
    category:{type:String, required:true},

    description:{type:String, required:true},
    control:{type:String, required:true},
    status:{type:String, enum:["compliant", "non-compliant", "partially-compliant", "not-assessed"], default:"not-assessed"},
    dueDate:{type:Date},
organization: {type: mongoose.Schema.Types.ObjectId,ref: "Organization",index: true},
    createdBy:{type:mongoose.Schema.Types.ObjectId, ref:"User", required:true}

},{timestamps:true}

);
const Compliance= mongoose.model("Compliance", compilanceSchema);

export default Compliance;