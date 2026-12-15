import slugify from "slugify";
import crypto from "node:crypto";

export const toSlug = (text: string): string =>
  slugify(text, { lower: true, strict: true, trim: true });

// Adds 6 random characters so two posts with the same title never clash
export const toUniqueSlug = (text: string): string =>
  `${toSlug(text)}-${crypto.randomBytes(3).toString("hex")}`;