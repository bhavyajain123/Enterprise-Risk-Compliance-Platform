import mongoose from "mongoose";
const auditChainStateSchema= new mongoose.Schema(
    {_id:{type:String, default:"audit-log-chain"},
    lastSequence:{type:Number, required:true, default:0},
    lastHash:{type:String, required:true, default:"GENESIS"}
},{timestamps:true,
    versionKey:false
}
);
const AuditChainState= mongoose.model("AuditChainState", auditChainStateSchema);

export default AuditChainState;