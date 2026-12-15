import express, { Request, Response } from "express";
import { notFound, errorHandler } from "./middlewares/error.middleware";

const app = express();

app.use(express.json());

app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Blog API is running",
  });
});

app.get("/api/test-error", () => {
  throw new Error("Secret database detail");
});

// Must come AFTER all routes
app.use(notFound);
app.use(errorHandler);

export default app;