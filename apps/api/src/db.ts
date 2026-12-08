import mongoose from "mongoose";

export async function connectDb(uri: string) {
  mongoose.set("strictQuery", true);
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  return mongoose.connect(uri, {
    dbName: "bookclub",
    serverSelectionTimeoutMS: 20_000,
  });
}
