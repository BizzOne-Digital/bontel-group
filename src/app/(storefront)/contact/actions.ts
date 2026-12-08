"use server";

import { connectDB } from "@/lib/db/connect";
import { rateLimit } from "@/lib/auth/rate-limit";
import { getClientIp } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email";
import { ContactMessage } from "@/models/Content";
import { contactSchema, fieldErrors } from "@/validations";
import type { ActionResult } from "@/types";

export async function submitContact(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  // Spam protection: honeypot field and implausibly fast submissions are silently accepted but dropped.
  if (d.website || (d.startedAt && Date.now() - d.startedAt < 2500)) {
    return { ok: true, message: "Thanks! Your message has been sent." };
  }

  try {
    const ip = await getClientIp();
    if (!(await rateLimit(`contact:${ip}`, 5, 3600))) {
      return { ok: false, error: "Too many messages from this connection. Please try again later or call us." };
    }
    await connectDB();
    await ContactMessage.create({
      name: d.name,
      email: d.email,
      phone: d.phone,
      subject: d.subject,
      partNumber: d.partNumber,
      message: d.message,
      ip,
    });
  } catch (err) {
    console.error("[contact]", err);
    return { ok: false, error: "We couldn't send your message right now. Please email or call us directly." };
  }

  const to = process.env.CONTACT_EMAIL || "info@bontel.ca";
  await sendEmail({
    to,
    replyTo: d.email,
    subject: `New website inquiry: ${d.subject}`,
    text: `Name: ${d.name}\nEmail: ${d.email}\nPhone: ${d.phone || "-"}\nPart number: ${d.partNumber || "-"}\n\n${d.message}`,
  });

  return { ok: true, message: "Thanks! Your message has been sent. Our team will get back to you soon." };
}
