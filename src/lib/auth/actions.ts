"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/models/User";
import { audit } from "@/lib/security";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/utils";
import { loginSchema, registerSchema, fieldErrors } from "@/validations";
import type { ActionResult } from "@/types";
import { rateLimit } from "./rate-limit";
import { createSession, destroySession, getClientIp, getCurrentUser, invalidateUserSessions } from "./session";
import { randomToken, sha256 } from "./crypto";

/** Only allow same-site relative redirects after login (prevents open redirects). */
function safeNext(next: unknown, fallback: string) {
  const s = typeof next === "string" ? next : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : fallback;
}

// Equalize timing when the email does not exist by comparing against a real hash.
let dummyHash: string | null = null;
async function getDummyHash() {
  dummyHash ??= await bcrypt.hash(randomToken(12), 12);
  return dummyHash;
}

async function verifyLogin(formData: FormData, role: "customer" | "admin"): Promise<ActionResult<{ next: string }>> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: "Enter your email and password.", fieldErrors: fieldErrors(parsed.error) };
  const { email, password } = parsed.data;
  try {
    const ip = await getClientIp();
    const allowedIp = await rateLimit(`login:${role}:${ip}`, 10, 900);
    const allowedAcct = await rateLimit(`login:${role}:${email}`, 6, 900);
    if (!allowedIp || !allowedAcct) return { ok: false, error: "Too many login attempts. Please wait 15 minutes and try again." };

    await connectDB();
    const user = await User.findOne({ email }).select("+passwordHash role active name email");
    const valid = await bcrypt.compare(password, user?.passwordHash ?? (await getDummyHash()));
    if (!user || !valid || !user.active) return { ok: false, error: "Incorrect email or password." };
    if (role === "admin" && user.role !== "admin") return { ok: false, error: "Incorrect email or password." };

    await createSession(String(user._id), user.role as "customer" | "admin");
    user.lastLoginAt = new Date();
    await user.save();
    if (user.role === "admin") {
      await audit({ id: String(user._id), email: user.email, name: user.name, role: "admin" }, "admin.login");
    }
  } catch (err) {
    console.error("[login]", err);
    return { ok: false, error: "Login is temporarily unavailable. Please try again shortly." };
  }
  return { ok: true, data: { next: safeNext(formData.get("next"), role === "admin" ? "/admin" : "/account") } };
}

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const res = await verifyLogin(formData, "customer");
  if (!res.ok) return res;
  redirect(res.data!.next);
}

export async function adminLoginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const res = await verifyLogin(formData, "admin");
  if (!res.ok) return res;
  redirect(res.data!.next.startsWith("/admin") ? res.data!.next : "/admin");
}

export async function registerAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const { name, email, password } = parsed.data;
  try {
    const ip = await getClientIp();
    if (!(await rateLimit(`register:${ip}`, 5, 3600))) return { ok: false, error: "Too many sign-ups from this connection. Try again later." };
    await connectDB();
    if (await User.exists({ email })) return { ok: false, error: "An account with this email already exists.", fieldErrors: { email: ["Already registered — try logging in."] } };
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: "customer" });
    await createSession(String(user._id), "customer");
  } catch (err) {
    console.error("[register]", err);
    return { ok: false, error: "Registration is temporarily unavailable." };
  }
  redirect(safeNext(formData.get("next"), "/account"));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function adminLogoutAction() {
  const user = await getCurrentUser();
  if (user) await audit(user, "admin.logout");
  await destroySession();
  redirect("/admin/login");
}

export async function forgotPasswordAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const email = z.string().trim().toLowerCase().email().safeParse(formData.get("email"));
  const generic: ActionResult = { ok: true, message: "If an account exists for that email, we've sent a password reset link." };
  if (!email.success) return { ok: false, error: "Enter a valid email address." };
  try {
    const ip = await getClientIp();
    if (!(await rateLimit(`forgot:${ip}`, 5, 3600))) return generic;
    await connectDB();
    const user = await User.findOne({ email: email.data, active: true });
    if (user) {
      const token = randomToken(32);
      await User.updateOne(
        { _id: user._id },
        { resetTokenHash: sha256(token), resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000) }
      );
      await sendEmail({
        to: user.email,
        subject: "Reset your FindYourParts password",
        text: `Hi ${user.name},\n\nUse the link below to reset your password. It expires in 1 hour and can be used once.\n\n${siteUrl()}/reset-password?token=${token}\n\nIf you didn't request this, you can ignore this email.`,
      });
    }
  } catch (err) {
    console.error("[forgot]", err);
  }
  return generic;
}

export async function resetPasswordAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const schema = z.object({ token: z.string().min(20).max(200), password: registerSchema.shape.password });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: "Please choose a stronger password.", fieldErrors: fieldErrors(parsed.error) };
  try {
    await connectDB();
    // Single-use: the token hash is cleared atomically in the same update that sets the new password.
    const user = await User.findOneAndUpdate(
      { resetTokenHash: sha256(parsed.data.token), resetTokenExpires: { $gt: new Date() } },
      { passwordHash: await bcrypt.hash(parsed.data.password, 12), $unset: { resetTokenHash: 1, resetTokenExpires: 1 } },
      { returnDocument: "after" }
    );
    if (!user) return { ok: false, error: "This reset link is invalid or has expired. Request a new one." };
    await invalidateUserSessions(String(user._id));
  } catch (err) {
    console.error("[reset]", err);
    return { ok: false, error: "Password reset is temporarily unavailable." };
  }
  return { ok: true, message: "Your password has been updated. You can now log in." };
}
