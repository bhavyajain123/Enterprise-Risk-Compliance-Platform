import mongoose,{Schema} from "mongoose";
const organizationMemberSchema= new Schema({
    organization:{type:Schema.Types.ObjectId, ref:"Organization", required:true},
    user:{type:Schema.Types.ObjectId, ref:"User", required:true},
    role:{type:String, enum:["owner","admin","manager","employee"], default:"employee", required:true},
    status: {type: String,enum: ["active", "suspended"],default: "active"},
    addedBy: {type: Schema.Types.ObjectId,ref: "User",required: true}
},{timestamps:true}

);
organizationMemberSchema.index({organization: 1, user: 1},{unique: true});
organizationMemberSchema.index({ user: 1, status: 1 });
organizationMemberSchema.index({ organization: 1, role: 1 });

const OrganizationMember = mongoose.model("OrganizationMember",organizationMemberSchema);
export default OrganizationMember;