import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { registerUser, loginUser, logoutUser } from "../services/auth.service";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await registerUser(req.body);

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: { user, token },
  });
});


export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await loginUser(req.body);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: { user, token },
  });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await logoutUser(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});