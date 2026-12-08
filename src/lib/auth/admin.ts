import "server-only";
import { getCurrentUser, type SessionUser } from "./session";

export class AdminAuthError extends Error {}

/**
 * For Server Actions: verify the caller is an admin INSIDE the action. Proxy/layout checks
 * alone are never relied on, because actions can be invoked directly.
 */
export async function assertAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") throw new AdminAuthError("Not authorized");
  return user;
}

/** Wrap an admin action so auth failures and unexpected errors return a safe message. */
export async function adminAction<T>(
  fn: (admin: SessionUser) => Promise<{ ok: true; data?: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string[]> }>
) {
  try {
    const admin = await assertAdmin();
    return await fn(admin);
  } catch (err) {
    if (err instanceof AdminAuthError) return { ok: false as const, error: "Your session has expired. Please log in again." };
    if ((err as { code?: number }).code === 11000) {
      const key = Object.keys((err as { keyValue?: object }).keyValue ?? {})[0] ?? "value";
      return { ok: false as const, error: `That ${key} is already in use.`, fieldErrors: { [key]: ["Already in use"] } };
    }
    // Next.js redirect()/notFound() throw control-flow errors that must propagate.
    if (err && typeof err === "object" && "digest" in err) throw err;
    console.error("[admin action]", err);
    return { ok: false as const, error: "Something went wrong. Please try again." };
  }
}
