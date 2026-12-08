import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { vi } from "vitest";

// Next.js cache APIs only work inside a Next request; make them no-ops for tests.
vi.mock("next/cache", () => ({
  cacheLife: () => {},
  cacheTag: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
  revalidatePath: () => {},
}));

let replset: MongoMemoryReplSet;

export async function startDb() {
  replset = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = replset.getUri("fyp_test");
  const { connectDB } = await import("@/lib/db/connect");
  await connectDB();
}

export async function stopDb() {
  await mongoose.disconnect();
  await replset?.stop();
}

export async function clearDb() {
  const db = mongoose.connection.db;
  if (!db) return;
  for (const c of await db.collections()) await c.deleteMany({});
}
