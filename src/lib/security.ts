import "server-only";
import sanitizeHtml from "sanitize-html";
import { connectDB } from "@/lib/db/connect";
import { AuditLog } from "@/models/Content";
import type { SessionUser } from "@/lib/auth/session";

/** CSRF defence for cookie-authenticated route handlers: require a same-origin request. */
export function isSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return req.method === "GET" || req.method === "HEAD";
  try {
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function sanitizeRichText(html: string) {
  return sanitizeHtml(html || "", {
    allowedTags: ["h2", "h3", "h4", "p", "br", "strong", "em", "u", "ul", "ol", "li", "a", "blockquote", "hr", "table", "thead", "tbody", "tr", "th", "td"],
    allowedAttributes: { a: ["href", "title", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
    },
  });
}

/** Convert plain text with blank-line paragraphs into safe HTML. */
export function textToHtml(text: string) {
  return sanitizeRichText(
    (text || "")
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/</g, "&lt;").replace(/\n/g, "<br/>")}</p>`)
      .join("")
  );
}

export async function audit(
  actor: SessionUser | null,
  action: string,
  entity?: string,
  entityId?: string,
  details?: Record<string, unknown>
) {
  try {
    await connectDB();
    await AuditLog.create({
      actor: actor?.id,
      actorEmail: actor?.email,
      action,
      entity,
      entityId,
      details,
    });
  } catch (err) {
    console.error("audit log failed", err);
  }
}
