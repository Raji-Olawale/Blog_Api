import { Types } from "mongoose";
import { User } from "../models/User";

export const isAuthorActive = async (
  authorId: Types.ObjectId | string
): Promise<boolean> => Boolean(await User.exists({ _id: authorId, isActive: true }));