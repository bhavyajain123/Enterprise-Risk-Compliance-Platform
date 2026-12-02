import mongoose from "mongoose";
const notificationSchema= new mongoose.Schema({
    organization:{type:mongoose.Schema.Types.ObjectId, ref:"Organization", required:true, index:true},
    recipient:{type:mongoose.Schema.Types.ObjectId, ref:"User",required:true, index:true},
  type: {
  type: String,
  enum: [
    "RISK",
    "COMPLIANCE",
    "AUDIT",
    "AUDIT_FINDING",
    "DOCUMENT",
    "INCIDENT",
    "SYSTEM"
  ],
  required: true
},
title: {
  type: String,
  required: true,
  trim: true
},
    message:{type:String, required:true, trim:true},
    link:{type:String, default:""},
    isRead:{type:Boolean, default:false},
    readAt:{type:Date, default:null}
},{timestamps:true}

);
notificationSchema.index({
  organization: 1,
  recipient: 1,
  isRead: 1,
  createdAt: -1
});

const Notification = mongoose.model("Notification",notificationSchema);

export default Notification;