import { Schema, model, Types } from "mongoose";

export interface ILike {
  user: Types.ObjectId;
  post: Types.ObjectId;
  createdAt: Date;
}

const likeSchema = new Schema<ILike>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// The BVAS machine: one like per user per post, enforced by the database
likeSchema.index({ user: 1, post: 1 }, { unique: true });

export const Like = model<ILike>("Like", likeSchema);