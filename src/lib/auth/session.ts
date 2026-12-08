import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { connectDB, isDbConfigured } from "@/lib/db/connect";
import { Session } from "@/models/Session";
import { User } from "@/models/User";
import { randomToken, sha256 } from "./crypto";
import type { Role } from "@/types";

export const SESSION_COOKIE = "fyp_session";
const SESSION_DAYS = 14;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export async function getClientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function createSession(userId: string, role: Role) {
  await connectDB();
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  const h = await headers();
  await Session.create({
    tokenHash: sha256(token),
    user: userId,
    role,
    expiresAt,
    userAgent: h.get("user-agent")?.slice(0, 300),
    ip: await getClientIp(),
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token && isDbConfigured()) {
    await connectDB();
    await Session.deleteOne({ tokenHash: sha256(token) });
  }
  jar.delete(SESSION_COOKIE);
}

/** Resolve the current user from the session cookie (deduplicated per request). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || !isDbConfigured()) return null;
  await connectDB();
  const session = await Session.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } }).lean();
  if (!session) return null;
  const user = await User.findById(session.user).select("name email role active").lean();
  if (!user || !user.active) return null;
  return { id: String(user._id), name: user.name, email: user.email, role: user.role as Role };
});

/** For server components / actions: redirect to login when not an admin. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/admin/login");
  return user;
}

export async function requireCustomer(next = "/account"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** For route handlers: returns the admin or null (caller responds 401/403). */
export async function getAdminOrNull() {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}

export async function invalidateUserSessions(userId: string) {
  await connectDB();
  await Session.deleteMany({ user: userId });
}
