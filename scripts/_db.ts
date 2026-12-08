import { config } from "dotenv";
import mongoose from "mongoose";

config({ path: ".env.local" });
config();

export async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set (add it to .env.local).");
    process.exit(1);
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return mongoose;
}
