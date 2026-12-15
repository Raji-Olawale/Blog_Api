import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./config/env";
import { User } from "./models/User";
import { Category } from "./models/Category";
import { Post } from "./models/Post";
import { Like } from "./models/Like";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const run = async () => {
  await mongoose.connect(env.mongoUri);
  // Wait until the unique indexes actually exist before testing them
  await Promise.all([User.init(), Category.init(), Post.init(), Like.init()]);

  const user = await User.create({
    name: "Scratch Author",
    email: "scratch-author@example.com",
    password: "Password123",
  });
  const category = await Category.create({ name: "Tech News!" });
  console.log("Category slug:", category.slug);

  const post = await Post.create({
    title: "My First Post!",
    content: "Hello world, this is my content.",
    author: user._id,
    category: category._id,
    tags: ["Tech", " tech ", "NEWS"],
  });
  console.log("Post slug:", post.slug, "| tags:", post.tags, "| status:", post.status);

  try {
    post.status = "published";
    await post.save();
  } catch (err: any) {
    console.log("Publish without excerpt:", err.errors?.excerpt?.message);
  }

  post.excerpt = "A short summary";
  await post.save();
  console.log("publishedAt set:", Boolean(post.publishedAt));

  await Like.create({ user: user._id, post: post._id });
  try {
    await Like.create({ user: user._id, post: post._id });
  } catch (err: any) {
    console.log("Duplicate like error code:", err.code);
  }

  // Cleanup
  await Like.deleteMany({ post: post._id });
  await Post.deleteOne({ _id: post._id });
  await Category.deleteOne({ _id: category._id });
  await User.deleteOne({ _id: user._id });
  await mongoose.disconnect();
};

run().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
});