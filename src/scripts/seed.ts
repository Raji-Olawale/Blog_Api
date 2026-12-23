import mongoose from "mongoose";
import { connectDB } from "../config/db";
import { User } from "../models/User";
import { Category } from "../models/Category";
import { passwordRule } from "../validators/auth.validator";

const seed = async (): Promise<void> => {
  await connectDB();

  try {
    const adminName = process.env.ADMIN_NAME?.trim();
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminName || adminEmail === undefined || !adminPassword) {
      throw new Error("ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required");
    }

    const passwordResult = passwordRule.safeParse(adminPassword);
    if (!passwordResult.success) {
      throw new Error("ADMIN_PASSWORD does not satisfy the password policy");
    }

    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log("Admin already exists; skipping admin creation");
    } else {
      await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: "admin",
      });
      console.log("Admin created");
    }

    const categoryNames = [
      "Technology",
      "Lifestyle",
      "Education",
      "Health",
      "Business",
    ];

    for (const name of categoryNames) {
      const existingCategory = await Category.findOne({ name });

      if (!existingCategory) {
        await Category.create({ name });
        console.log(`Category created: ${name}`);
      }
    }

    console.log("Seed completed");
  } finally {
    await mongoose.disconnect();
  }
};

seed().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Seed failed";
  console.error(message);
  process.exitCode = 1;
});
