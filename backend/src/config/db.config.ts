import mongoose from "mongoose";
import dns from "node:dns";

if (process.env.NODE_ENV !== "production") {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch {
    // Ignore in restricted environments
  }
}

const connectDB = async (MONGO_URI: string): Promise<void> => {
  if (!MONGO_URI) {
    console.error("MONGO_URI is missing!");
    if (process.env.NODE_ENV === "test") throw new Error("MONGO_URI is missing!");
    process.exit(1);
  }

  try {
    console.log("Connecting to MongoDB...");
    const conn = await mongoose.connect(MONGO_URI, {
      maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE) || 20,
      minPoolSize: Number(process.env.MONGO_MIN_POOL_SIZE) || 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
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
