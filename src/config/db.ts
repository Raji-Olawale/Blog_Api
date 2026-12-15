import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env";

// Development only: bypass ISP DNS problems with mongodb+srv://
if (env.nodeEnv === "development") {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(env.mongoUri);
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
  }
};