import { Schema, model } from "mongoose";
import { toSlug } from "../utils/slug";

export interface ICategory {
  name: string;
  description?: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [50, "Category name cannot exceed 50 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, "Description cannot exceed 300 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

// Build the slug from the name before validation runs
categorySchema.pre("validate", function () {
  if (this.isModified("name") && this.name) {
    this.slug = toSlug(this.name);
  }
});

export const Category = model<ICategory>("Category", categorySchema);