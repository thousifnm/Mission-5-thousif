import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

const uri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/turners_local";
export async function connectDb() {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, { autoIndex: true });
  console.log("[DB] connected:", uri);
}
