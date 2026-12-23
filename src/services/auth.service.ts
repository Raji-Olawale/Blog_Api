import { User } from "../models/User";
import { AppError } from "../utils/AppError";
import { signToken } from "../utils/jwt";
import bcrypt from "bcryptjs";
import { LoginInput, RegisterInput } from "../validators/auth.validator";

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

  const token = signToken(user.id, user.tokenVersion);

  return { user, token };
};


// A fake hash used to keep response time similar when the email does not exist
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12); 

export const loginUser = async (input: LoginInput) => {
  // Password is hidden by default (select: false), so we ask for it explicitly
  const user = await User.findOne({ email: input.email }).select("+password");

  if (!user) {
    await bcrypt.compare(input.password, DUMMY_HASH);
    throw new AppError("Invalid email or password", 401);
  }

  const passwordMatches = await user.comparePassword(input.password);
  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  // Checked AFTER the password, so only the real owner learns the account is deactivated
  if (!user.isActive) {
    throw new AppError("Your account has been deactivated. Please contact support.", 403);
  }

  const token = signToken(user.id, user.tokenVersion);

  return { user, token };
};

export const logoutUser = async (userId: string) => {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
};