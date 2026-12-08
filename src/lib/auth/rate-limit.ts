import "server-only";
import { connectDB } from "@/lib/db/connect";
import { RateLimit } from "@/models/Session";

/**
 * Fixed-window rate limiter backed by MongoDB so it holds across serverless instances.
 * Returns true when the request is allowed.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  await connectDB();
  const now = new Date();
  const windowStart = Math.floor(now.getTime() / (windowSeconds * 1000));
  const fullKey = `${key}:${windowStart}`;
  const doc = await RateLimit.findOneAndUpdate(
    { key: fullKey },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + windowSeconds * 1000) } },
    { upsert: true, returnDocument: "after" }
  ).lean();
  return (doc?.count ?? 0) <= limit;
}
