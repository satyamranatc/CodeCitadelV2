import "server-only";
import { SITE_NAME, SITE_URL } from "./site";

const RESEND_URL = "https://api.resend.com/emails";
const BATCH_URL = "https://api.resend.com/emails/batch";

export interface EmailMessage {
  to: string;
  subject: string;
  heading: string;
  body: string;
  quote?: string;
  ctaLabel: string;
  ctaPath: string;
}

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY?.trim());
const sender = () => process.env.EMAIL_FROM?.trim() || `${SITE_NAME} <notifications@codecitadel.in>`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderHtml(m: EmailMessage) {
  const url = `${SITE_URL}${m.ctaPath.startsWith("/") ? m.ctaPath : `/${m.ctaPath}`}`;
  const settingsUrl = `${SITE_URL}/settings`;
  return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#f5f7fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
    <p style="margin:0 0 12px;font-size:13px;font-weight:600;color:#4f46e5;">${esc(SITE_NAME)} Community</p>
    <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a;">${esc(m.heading)}</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">${esc(m.body)}</p>
    ${m.quote ? `<blockquote style="margin:0 0 20px;padding:12px 16px;border-left:3px solid #4f46e5;background:#f8fafc;border-radius:8px;font-size:14px;line-height:1.55;color:#1e293b;">${esc(m.quote)}</blockquote>` : ""}
    <a href="${esc(url)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:10px;">${esc(m.ctaLabel)}</a>
    <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      You received this email because you're on ${esc(SITE_NAME)}. <a href="${esc(settingsUrl)}" style="color:#4f46e5;">Manage email notifications</a>.
    </p>
  </div>
</body>
</html>`;
}

function renderText(m: EmailMessage) {
  const url = `${SITE_URL}${m.ctaPath.startsWith("/") ? m.ctaPath : `/${m.ctaPath}`}`;
  return [m.heading, "", m.body, ...(m.quote ? ["", `> ${m.quote}`] : []), "", `${m.ctaLabel}: ${url}`, "", `Manage notifications: ${SITE_URL}/settings`].join("\n");
}

function payload(m: EmailMessage) {
  return { from: sender(), to: [m.to], subject: m.subject, html: renderHtml(m), text: renderText(m) };
}

/** Sends a single email via Resend. No-ops cleanly if RESEND_API_KEY is not set. */
export async function sendEmail(m: EmailMessage): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key || !m.to || m.to.endsWith("@codecitadel.in")) return false;
  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(payload(m)),
    });
    if (!res.ok) console.warn("[email]", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (err) {
    console.warn("[email]", err instanceof Error ? err.message : err);
    return false;
  }
}

/** Sends up to 100 emails in one Resend batch call (used when notifying a user's followers). */
export async function sendEmailBatch(list: EmailMessage[]): Promise<void> {
  const key = process.env.RESEND_API_KEY?.trim();
  const valid = list.filter((m) => m.to && !m.to.endsWith("@codecitadel.in"));
  if (!key || !valid.length) return;
  for (let i = 0; i < valid.length; i += 100) {
    const chunk = valid.slice(i, i + 100).map(payload);
    try {
      const res = await fetch(BATCH_URL, {
        method: "POST",
        signal: AbortSignal.timeout(15_000),
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify(chunk),
      });
      if (!res.ok) console.warn("[email:batch]", res.status, await res.text().catch(() => ""));
    } catch (err) {
      console.warn("[email:batch]", err instanceof Error ? err.message : err);
    }
  }
}
