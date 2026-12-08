import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { seedBooks } from "../src/seed.js";

declare global {
  var __MONGO_URI__: string;
}

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  globalThis.__MONGO_URI__ = mongo.getUri();
  await mongoose.connect(globalThis.__MONGO_URI__);
});

beforeEach(async () => {
  await seedBooks();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});
