import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { changePassword, updateProfile } from "../services/user.service";

export const updateMyProfile = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await updateProfile(req.user!.id, req.body);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: { user },
    });
  }
);

export const changeMyPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const { token } = await changePassword(req.user!.id, req.body);

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
      data: { token },
    });
  }
);
