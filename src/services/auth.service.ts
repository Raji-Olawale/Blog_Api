import { User } from "../models/User";
import { AppError } from "../utils/AppError";
import { signToken } from "../utils/jwt";
import { RegisterInput } from "../validators/auth.validator";

export const registerUser = async (input: RegisterInput) => {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new AppError("An account with this email already exists", 409);
  }

  // Only these three fields are used. Role will always be the default: "user"
  const user = await User.create({
    name: input.name,
    email: input.email,
    password: input.password,
  });

  const token = signToken(user.id);

  return { user, token };
};