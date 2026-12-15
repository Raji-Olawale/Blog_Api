import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./config/env";
import { User } from "./models/User";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const run = async () => {
  await mongoose.connect(env.mongoUri);

  const email = "scratch-test@example.com";
  await User.deleteMany({ email });

  const user = await User.create({
    name: "Test User",
    email: "  Scratch-Test@Example.com ",
    password: "Password123",
  });

  console.log("JSON output:", user.toJSON());

  const fromDb = await User.findOne({ email }).select("+password");
  console.log("Stored password:", fromDb?.password);
  console.log("Correct password matches:", await fromDb?.comparePassword("Password123"));
  console.log("Wrong password matches:", await fromDb?.comparePassword("wrong"));

  try {
    await User.create({ name: "Copy", email, password: "Password123" });
  } catch (err: any) {
    console.log("Duplicate error code:", err.code);
  }

  await User.deleteMany({ email });
  await mongoose.disconnect();
};

run();