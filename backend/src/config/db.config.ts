import mongoose from "mongoose";
import dns from "node:dns";

try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch {
  // Ignore in restricted environments
}

const connectDB = async (MONGO_URI: string): Promise<void> => {
  if (!MONGO_URI) {
    console.error("MONGO_URI is missing!");
    if (process.env.NODE_ENV === "test") throw new Error("MONGO_URI is missing!");
    process.exit(1);
  }

  try {
    console.log("Connecting to MongoDB...");
    const conn = await mongoose.connect(MONGO_URI);
    mongoose.set('strictPopulate', false);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error: any) {
    console.error("MongoDB connection failed:", error.message);
    if (process.env.NODE_ENV === "test") {
      throw error;
    }
    process.exit(1);
  }
};

export default connectDB;
