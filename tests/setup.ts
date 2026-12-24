import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach } from "vitest";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "vitest-only-secret-do-not-use-outside-tests";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/blog-api-test-only";

const mongoServer = await MongoMemoryServer.create({
  binary: { version: "7.0.14" },
});
process.env.MONGODB_URI = mongoServer.getUri("blog-api-test");

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI as string);
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
});

beforeEach(async () => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) =>
      collection.deleteMany({})
    )
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});
