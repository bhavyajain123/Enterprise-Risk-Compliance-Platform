import mongoose from "mongoose";
import env from "./environment.js";

const connectDB = async (): Promise<void> => {
  try {await mongoose.connect(env.mongoUri);

    console.log("MongoDB connected successfully");
    console.log(`Database: ${mongoose.connection.name}`);
  } catch (error){
    console.error("MongoDB connection failed:", error);
    throw error;
  }
};

export default connectDB;