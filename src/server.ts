import mongoose from "mongoose";
import app from "./app";
import { env } from "./config/env";
import { connectDB } from "./config/db";

let server: ReturnType<typeof app.listen> | undefined;
let shuttingDown = false;

const shutdown = (signal: NodeJS.Signals) => {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`Received ${signal}. Starting graceful shutdown...`);

  if (!server) {
    void mongoose.connection.close().finally(() => process.exit(0));
    return;
  }

  server.close(async (error) => {
    if (error) {
      console.error("Error while stopping the HTTP server:", error);
    }

    try {
      await mongoose.connection.close();
      process.exit(error ? 1 : 0);
    } catch (mongooseError) {
      console.error("Error while closing the MongoDB connection:", mongooseError);
      process.exit(1);
    }
  });
};

const startServer = async () => {
  await connectDB();

  server = app.listen(env.port, () => {
    console.log(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
  });
};

void startServer();

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});