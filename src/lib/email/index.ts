import "server-only";
import nodemailer from "nodemailer";

export function isEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;
function getTransport() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Sends an email when SMTP is configured; otherwise logs and returns false (never throws). */
export async function sendEmail(opts: { to: string; subject: string; text: string; replyTo?: string }) {
  if (!isEmailConfigured()) {
    console.info(`[email] SMTP not configured — skipped "${opts.subject}"`);
    return false;
  }
  try {
    await getTransport().sendMail({
      from: process.env.FROM_EMAIL || process.env.SMTP_USER,
      to: opts.to,
      replyTo: opts.replyTo,
      subject: opts.subject,
      text: opts.text,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#101828">${esc(opts.text).replace(/\n/g, "<br/>")}</div>`,
    });
    return true;
  } catch (err) {
    console.error("[email] send failed", err);
    return false;
  }
}
