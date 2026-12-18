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
  /** Who it is about. Their initial stands in a circle at the top. */
  from?: string;
  /** What the quote belongs to, such as the post someone replied to. */
  about?: { label: string; text: string };
  ctaLabel: string;
  ctaPath: string;
}

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY?.trim());
const sender = () => process.env.EMAIL_FROM?.trim() || `${SITE_NAME} <notifications@codecitadel.in>`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Exported so a test can look at it. */
export function renderHtml(m: EmailMessage) {
  const url = `${SITE_URL}${m.ctaPath.startsWith("/") ? m.ctaPath : `/${m.ctaPath}`}`;
  const settingsUrl = `${SITE_URL}/settings`;
  const initial = [...(m.from?.trim() ?? "")][0]?.toUpperCase();
  // Tables and inline styles, because Gmail and Outlook drop nearly everything else. The hidden line is what an inbox shows after the subject.
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(m.heading)}</title></head>
<body style="margin:0;padding:0;background:#f5f7fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;">${esc(m.quote ?? m.body)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fb;"><tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
      <tr><td style="padding:0 4px 16px;font-size:15px;font-weight:700;color:#4338ca;">${esc(SITE_NAME)}</td></tr>
      <tr><td style="background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;padding:32px 28px;">
        ${initial ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px;"><tr><td width="52" height="52" align="center" valign="middle" style="width:52px;height:52px;border-radius:26px;background:#e0e7ff;color:#4338ca;font-size:22px;font-weight:700;">${esc(initial)}</td></tr></table>` : ""}
        <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:#0f172a;">${esc(m.heading)}</h1>
        ${m.body ? `<p style="margin:0 0 18px;font-size:16px;line-height:1.6;color:#334155;">${esc(m.body)}</p>` : ""}
        ${m.quote ? `<div style="margin:0 0 ${m.about ? 12 : 24}px;padding:16px 18px;background:#eef2ff;border-radius:4px 16px 16px 16px;font-size:16px;line-height:1.6;color:#0f172a;">${esc(m.quote)}</div>` : ""}
        ${m.about ? `<p style="margin:0 0 24px;font-size:14px;line-height:1.55;color:#64748b;"><strong style="color:#475569;">${esc(m.about.label)}:</strong> ${esc(m.about.text)}</p>` : ""}
        <a href="${esc(url)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;line-height:1.2;padding:14px 24px;border-radius:999px;">${esc(m.ctaLabel)}</a>
      </td></tr>
      <tr><td style="padding:18px 4px 0;font-size:13px;line-height:1.55;color:#64748b;">You get this because you're on ${esc(SITE_NAME)}. Too many? <a href="${esc(settingsUrl)}" style="color:#4338ca;">Turn these emails off</a> in Settings.</td></tr>
    </table>
  </td></tr></table>
</body>
</html>`;
}

function renderText(m: EmailMessage) {
  const url = `${SITE_URL}${m.ctaPath.startsWith("/") ? m.ctaPath : `/${m.ctaPath}`}`;
  return [m.heading, ...(m.body ? ["", m.body] : []), ...(m.quote ? ["", `> ${m.quote}`] : []), ...(m.about ? ["", `${m.about.label}: ${m.about.text}`] : []), "", `${m.ctaLabel}: ${url}`, "", `Turn these emails off: ${SITE_URL}/settings`].join("\n");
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
