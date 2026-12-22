import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { BRAND_COLORS as C } from "./email-look";
import { SITE_NAME, SITE_URL } from "./site";

const RESEND_URL = "https://api.resend.com/emails", MANY = 100;

export interface EmailMessage {
  to: string;
  subject: string;
  /** The line an inbox shows after the subject. It adds something the subject doesn't say. */
  preview: string;
  heading: string;
  body?: string;
  /** The words of a person: a reply, a teacher's note, a post. */
  quote?: string;
  /** Whose words they are. Their initial stands beside their name. */
  from?: string;
  /** What the quote belongs to, such as the post someone replied to. */
  about?: { label: string; text: string };
  /** A few short facts, such as when an exam opens. */
  facts?: [label: string, value: string][];
  /** One of the little characters in public/email. `npm run email:art` draws them. */
  art: EmailArt;
  ctaLabel: string;
  ctaPath: string;
  /** Why it came, said at the bottom. */
  why: string;
  /** Whose account it is. With it the email can be turned off. Leave it out only for what someone must get, such as an invitation. */
  user?: string;
}
export type EmailArt = "bubble" | "trophy" | "target" | "editor" | "rocket" | "books";

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY?.trim());
const sender = () => process.env.EMAIL_FROM?.trim() || `${SITE_NAME} <notifications@codecitadel.in>`;
const urlOf = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lines = (s: string) => esc(s).replace(/\n+/g, "<br>");

/** Lets a mail app turn emails off for one person without a sign-in, which Gmail asks for before it trusts a sender. It can do nothing else. */
const stamp = (user: string) => { const key = process.env.AUTH0_SECRET; return key ? createHmac("sha256", key).update(`email-off:${user}`).digest("base64url") : null; };
export function mayTurnOff(user: string, given: string) {
  const want = Buffer.from(stamp(user) ?? ""), got = Buffer.from(given);
  return want.length > 0 && want.length === got.length && timingSafeEqual(want, got);
}

/** Exported so a test can look at it. */
export function renderHtml(m: EmailMessage) {
  const initial = [...(m.from?.trim() ?? "")][0]?.toUpperCase(), font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;", table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
  // Tables and inline styles, because Gmail and Outlook drop nearly everything else. The spaces after the preview keep the inbox from adding the text below it.
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(m.subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};${font}color:${C.ink};">
  <div style="display:none;max-height:0;overflow:hidden;">${esc(m.preview)}${"&#8199;&#847; ".repeat(60)}</div>
  <table ${table} width="100%" style="background:${C.bg};"><tr><td align="center" style="padding:28px 12px 36px;">
    <table ${table} width="100%" style="max-width:520px;">
      <tr><td style="padding:0 6px 16px;${font}font-size:18px;font-weight:700;letter-spacing:-0.3px;"><a href="${esc(SITE_URL)}" style="color:${C.ink};text-decoration:none;">code<span style="color:${C.brand};">citadel</span></a></td></tr>
      <tr><td style="background:#ffffff;border:1px solid ${C.line};border-radius:20px;padding:28px 24px;${font}">
        <img src="${esc(urlOf(`/email/${m.art}.png`))}" width="64" height="64" alt="" style="display:block;border:0;margin:0 0 16px;">
        <h1 style="margin:0 0 ${m.body ? 8 : 20}px;font-size:23px;line-height:1.3;font-weight:700;letter-spacing:-0.2px;color:${C.ink};">${esc(m.heading)}</h1>
        ${m.body ? `<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:${C.muted};">${lines(m.body)}</p>` : ""}
        ${m.quote ? `<table ${table} width="100%" style="margin:0 0 20px;"><tr><td style="background:${C.soft};border-radius:16px;padding:16px 18px;font-size:16px;line-height:1.6;color:${C.ink};">${initial ? `<table ${table} style="margin:0 0 10px;"><tr><td width="30" height="30" align="center" valign="middle" style="width:30px;height:30px;border-radius:15px;background:${C.brand};color:#ffffff;font-size:14px;font-weight:700;">${esc(initial)}</td><td style="padding-left:10px;font-size:15px;font-weight:600;color:${C.ink};">${esc(m.from!)}</td></tr></table>` : ""}${lines(m.quote)}</td></tr></table>` : ""}
        ${m.about ? `<p style="margin:0 0 20px;font-size:14px;line-height:1.55;color:${C.muted};"><strong style="color:${C.ink};font-weight:600;">${esc(m.about.label)}:</strong> ${esc(m.about.text)}</p>` : ""}
        ${m.facts?.length ? `<table ${table} width="100%" style="margin:0 0 22px;border-top:1px solid ${C.line};">${m.facts.map(([k, v]) => `<tr><td style="padding:11px 12px 11px 0;border-bottom:1px solid ${C.line};font-size:15px;color:${C.muted};">${esc(k)}</td><td align="right" style="padding:11px 0;border-bottom:1px solid ${C.line};font-size:15px;font-weight:600;color:${C.ink};">${esc(v)}</td></tr>`).join("")}</table>` : ""}
        <table ${table}><tr><td style="background:${C.brand};border-radius:12px;"><a href="${esc(urlOf(m.ctaPath))}" style="display:inline-block;padding:14px 26px;font-size:16px;line-height:1.2;font-weight:600;color:#ffffff;text-decoration:none;">${esc(m.ctaLabel)}</a></td></tr></table>
      </td></tr>
      <tr><td style="padding:18px 6px 0;${font}font-size:13px;line-height:1.6;color:${C.muted};">${esc(m.why)}${m.user ? ` <a href="${esc(urlOf("/settings"))}" style="color:${C.brandStrong};">Turn emails off</a>` : ""}<br>The Prime Step, Indore</td></tr>
    </table>
  </td></tr></table>
</body>
</html>`;
}

function renderText(m: EmailMessage) {
  return [
    m.heading, m.body, m.quote && `${m.from ? `${m.from}: ` : ""}"${m.quote}"`, m.about && `${m.about.label}: ${m.about.text}`, m.facts?.map(([k, v]) => `${k}: ${v}`).join("\n"),
    `${m.ctaLabel}: ${urlOf(m.ctaPath)}`, `${m.why}${m.user ? ` Turn emails off: ${urlOf("/settings")}` : ""}`,
  ].filter(Boolean).join("\n\n");
}

function payload(m: EmailMessage) {
  const t = m.user && stamp(m.user);
  return {
    from: sender(), to: [m.to], subject: m.subject.replace(/\s+/g, " "), html: renderHtml(m), text: renderText(m),
    ...(t && { headers: { "List-Unsubscribe": `<${urlOf(`/api/email/off?u=${m.user}&t=${t}`)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
  };
}
async function post(url: string, body: unknown) {
  try {
    const res = await fetch(url, { method: "POST", signal: AbortSignal.timeout(15_000), headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}` }, body: JSON.stringify(body) });
    if (!res.ok) console.warn("[email]", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (err) { console.warn("[email]", err instanceof Error ? err.message : err); return false; }
}
const canGet = (m: EmailMessage) => Boolean(m.to) && !m.to.endsWith("@codecitadel.in");

/** Sends one email. Without RESEND_API_KEY it quietly does nothing. */
export const sendEmail = async (m: EmailMessage) => emailConfigured() && canGet(m) && post(RESEND_URL, payload(m));
/** The same email to many people, each on their own, a hundred in a request. */
export async function sendEmailBatch(list: EmailMessage[]) {
  const good = emailConfigured() ? list.filter(canGet) : [];
  for (let i = 0; i < good.length; i += MANY) await post(`${RESEND_URL}/batch`, good.slice(i, i + MANY).map(payload));
}
