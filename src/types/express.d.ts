import { HydratedDocument } from "mongoose";
import { IUser, IUserMethods } from "../models/User";

declare global {
  namespace Express {
    interface Request {
      user?: HydratedDocument<IUser, IUserMethods>;
    }

    interface Locals {
      query?: unknown;
      params?: unknown;
    }
  }
}

export {};
