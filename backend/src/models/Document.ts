import mongoose,{Schema} from "mongoose";
const documentSchema= new Schema({

    organization:{type:Schema.Types.ObjectId, ref:"Organization", required:true, index:true},
    uploadedBy:{type:Schema.Types.ObjectId, ref:"User", required:true},
    originalName:{type:String, required:true, trim:true},
    storedName:{type:String,required:true, unique:true},
    storagePath:{type:String, required:true},
    mimeType: { type: String, required: true },
    extension:{type:String, required:true},
    size:{type:Number, required:true, min:1},
    category:{type:String,enum:[ "policy","compliance","audit","risk","contract","other"], default:"other"},
    status:{type:String, enum:["uploaded","processing","processed","failed"], default:"uploaded"},
    description:{type:String, maxlength:1000, default:""}
},{timestamps:true}

);
documentSchema.index({ organization: 1, createdAt: -1});
documentSchema.index({ organization: 1, status: 1});
documentSchema.index({ uploadedBy: 1});
const Document = mongoose.model("Document", documentSchema);

export default Document;