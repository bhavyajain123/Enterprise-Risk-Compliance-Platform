import mongoose,{Schema} from "mongoose";
const complianceFrameworkSchema = new Schema({
    organization:{type:Schema.Types.ObjectId, ref:"Organization",required:true,index:true},
    name:{type:String, required:true, trim:true},
    code:{type:String, required:true, uppercase:true, trim:true},
    version:{type:String,default:"1.0"},
    description:{type:String, required:true, trim:true},
    status:{type:String, enum:["active","inactive","archived"], default:"active"},
    createdBy:{type:Schema.Types.ObjectId, ref:"User", required:true},
},
{timestamps:true}

);
complianceFrameworkSchema.index({ organization: 1, code: 1 } ,{ unique: true }
);

const ComplianceFramework = mongoose.model("ComplianceFramework", complianceFrameworkSchema);


export default ComplianceFramework;