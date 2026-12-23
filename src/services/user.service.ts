import { User } from "../models/User";
import { AppError } from "../utils/AppError";
import { UpdateProfileInput } from "../validators/user.validator";
import { ChangePasswordInput } from "../validators/auth.validator";
import { signToken } from "../utils/jwt";

export const updateProfile = async (
  userId: string,
  input: UpdateProfileInput
) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { name: input.name },
    { returnDocument: "after", runValidators: true }
  );

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const changePassword = async (
  userId: string,
  input: ChangePasswordInput
) => {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const passwordMatches = await user.comparePassword(input.currentPassword);

  if (!passwordMatches) {
    throw new AppError("Current password is incorrect", 400);
  }

  user.password = input.newPassword;
  await user.save();

  const token = signToken(user.id, user.tokenVersion);
  return { token };
};
