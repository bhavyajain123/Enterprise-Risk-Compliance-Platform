import mongoose from "mongoose";
const riskSchema= new mongoose.Schema({
    title:{type:String, required:true, trim:true},
    description:{type:String, required:true},
    category:{type:String, required:true},

    likelihood:{type:Number, required:true, min:1, max:5},
    impact:{type:Number, required:true, min:1,max:5},
    riskScore:{type:Number, required:true},
    severity:{type:String, enum:["low","medium","high","critical"], required:true},
    status:{type:String, enum:["open","in-progress","mitigated","closed"], default:"open"},
    organization: {type: mongoose.Schema.Types.ObjectId,ref: "Organization",index: true},
    createdBy:{type:mongoose.Schema.Types.ObjectId, ref:"User", required:true}
},{timestamps:true}

);

const Risk= mongoose.model("Risk", riskSchema);
export default Risk;