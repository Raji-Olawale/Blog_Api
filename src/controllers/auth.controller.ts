import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { registerUser } from "../services/auth.service";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await registerUser(req.body);

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: { user, token },
  });
});