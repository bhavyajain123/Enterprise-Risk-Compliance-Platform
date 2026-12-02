import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import AuditLog from "../models/AuditLog.js";

const testAuditLogSecurity= async()=>{
    try{
        await mongoose.connect(process.env.MONGO_URI as string);
        const log= await AuditLog.findOne();

        if(!log){
            console.log("no audit log found for testing");
            return;
        }
        console.log("testing log id", log._id);
        try{
            await AuditLog.updateOne(
                {_id: log._id},
                {$set:{description:"tampered log"}}
            );
            console.log("warning: update was not blocked");
        }catch(error){
            console.log("pass:update blocked");
            console.log((error as Error).message);
        }
          try {
      await AuditLog.deleteOne({ _id: log._id });

      console.log("WARNING: Delete was not blocked");
    } catch (error) {
      console.log("PASS: Delete blocked");
      console.log((error as Error).message);
    }

  } catch (error) {
    console.error("Security test error:", error);
  } finally {
    await mongoose.disconnect();
  }
};

testAuditLogSecurity();
