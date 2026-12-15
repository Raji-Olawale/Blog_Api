import { Schema, model, Types } from "mongoose";
import { toUniqueSlug } from "../utils/slug";

export type PostStatus = "draft" | "published";

export interface IPost {
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  featuredImage?: string;
  author: Types.ObjectId;
  category: Types.ObjectId;
  tags: string[];
  status: PostStatus;
  publishedAt?: Date;
  viewCount: number;
  likesCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<IPost>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
    },
    content: {
      type: String,
      required: [true, "Content is required"],
      trim: true,
    },
    excerpt: {
      type: String,
      trim: true,
      maxlength: [300, "Excerpt cannot exceed 300 characters"],
      required: [
        function (this: IPost) {
          return this.status === "published";
        },
        "Excerpt is required to publish a post",
      ],
    },
    featuredImage: {
      type: String,
      trim: true,
      match: [/^https?:\/\/.+/, "Featured image must be a valid URL"],
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
    },
    tags: {
      type: [String],
      default: [],
      set: (tags: string[]) => [
        ...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean)),
      ],
      validate: [(v: string[]) => v.length <= 10, "A post can have at most 10 tags"],
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
    publishedAt: Date,
    viewCount: { type: Number, default: 0 },
    likesCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Create the slug once, when the post is first created
postSchema.pre("validate", function () {
  if (this.isNew && this.title) {
    this.slug = toUniqueSlug(this.title);
  }
});

// Record the first time a post is published
postSchema.pre("save", function () {
  if (this.isModified("status") && this.status === "published" && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});

// Indexes for the queries we'll run most often
postSchema.index({ status: 1, publishedAt: -1 });
postSchema.index({ category: 1, status: 1 });
postSchema.index({ tags: 1 });
postSchema.index({ author: 1, status: 1 });
postSchema.index(
  { title: "text", excerpt: "text", content: "text" },
  { weights: { title: 10, excerpt: 5, content: 1 } }
);

export const Post = model<IPost>("Post", postSchema);