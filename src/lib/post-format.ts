/**
 * Pure, safe inline formatter for Community post captions (no raw HTML ever).
 *
 * Supports:
 * - **bold** and *bold* (without breaking arithmetic like "2 * 3")
 * - ==highlighted text== (contrasting warm amber-gold highlight pill)
 * - [Link label](https://example.com) named links and bare https:// URLs
 * - `inline code` and #hashtags
 */

import { customEmojiOf, cutEmojis } from "./community-emojis";

export const MAX_POST_IMAGES = 6;

export type InlineToken =
  | { type: "text"; value: string }
  | { type: "bold"; value: string }
  | { type: "highlight"; value: string }
  | { type: "code"; value: string }
  | { type: "tag"; value: string }
  | { type: "emoji"; code: string }
  | { type: "link"; url: string; label: string; tail: string };

/** Only http(s) URLs are ever turned into links. */
export function safeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : /^[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(trimmed) ? `https://${trimmed}` : "";
  if (!withProto) return null;
  try {
    const u = new URL(withProto);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

const short = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "");
/** A label that looks like one address while the link goes to another is a trick, so then the real address is shown. */
function honest(label: string, url: string): string {
  const said = label.match(/^(?:https?:\/\/)?(?:www\.)?((?:[\w-]+\.)+[a-z]{2,})(?:[/?#:]|$)/i)?.[1]?.toLowerCase(); if (!said) return label || short(url);
  const host = new URL(url).hostname.replace(/^www\./, ""); return host === said || host.endsWith(`.${said}`) ? label : short(url);
}

const TOKEN_RE =
  /\[([^\]\n]{1,80})\]\((https?:\/\/[^\s)<>"]+)\)|(https?:\/\/[^\s<>"]+)|(?<=^|\s)(#[\p{L}\p{N}_]{2,30})|==([^=\n]+)==|\*\*([^*\n]+)\*\*|(?<!\*)\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\*)|`([^`\n]+)`|:([a-z][a-z0-9_]{1,19}):/gu;

export function tokenizeInline(text: string): InlineToken[] {
  const out: InlineToken[] = [];
  let cursor = 0;
  for (const m of text.matchAll(TOKEN_RE)) {
    const at = m.index ?? 0;
    if (at > cursor) out.push({ type: "text", value: text.slice(cursor, at) });

    if (m[1] !== undefined && m[2] !== undefined) {
      const url = safeHttpUrl(m[2]);
      if (url) out.push({ type: "link", url, label: honest(m[1].trim(), url), tail: "" });
      else out.push({ type: "text", value: m[0] });
    } else if (m[3] !== undefined) {
      const url = m[3].replace(/[),.!?;:]+$/, "");
      const tail = m[3].slice(url.length);
      const valid = safeHttpUrl(url);
      if (valid) out.push({ type: "link", url: valid, label: short(url), tail });
      else out.push({ type: "text", value: m[0] });
    } else if (m[4] !== undefined) {
      out.push({ type: "tag", value: m[4] });
    } else if (m[5] !== undefined) {
      const inner = m[5].trim();
      if (inner) out.push({ type: "highlight", value: m[5] });
      else out.push({ type: "text", value: m[0] });
    } else if (m[6] !== undefined) {
      const inner = m[6].trim();
      if (inner) out.push({ type: "bold", value: m[6] });
      else out.push({ type: "text", value: m[0] });
    } else if (m[7] !== undefined) {
      out.push({ type: "bold", value: m[7] });
    } else if (m[8] !== undefined) {
      out.push({ type: "code", value: m[8] });
    } else if (m[9] !== undefined) {
      if (customEmojiOf(m[9])) out.push({ type: "emoji", code: m[9].toLowerCase() });
      else out.push({ type: "text", value: m[0] });
    }

    cursor = at + m[0].length;
  }
  if (cursor < text.length) out.push({ type: "text", value: text.slice(cursor) });
  return out;
}

/** Extracts a YouTube video ID from watch, share, shorts, or embed URLs. */
export function youtubeId(text: string): string | null {
  const m = text.match(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/i);
  return m?.[1] ?? null;
}

/** First non-YouTube HTTP(S) URL in the caption (supports both [label](https://...) and bare URLs). */
export function extractFirstLink(text: string): { url: string; label?: string } | null {
  for (const tok of tokenizeInline(text)) {
    if (tok.type === "link" && !youtubeId(tok.url)) {
      const bare = tok.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
      const cleanLabel = tok.label.replace(/\/$/, "");
      return { url: tok.url, ...(cleanLabel !== bare && { label: tok.label }) };
    }
  }
  return null;
}

/** True when the caption contains formatting syntax or an emoji that will look different, so it is worth previewing before publishing. */
export function hasFormattingSyntax(text: string): boolean {
  return tokenizeInline(text).some((t) => t.type === "bold" || t.type === "highlight" || t.type === "code" || t.type === "link") || cutEmojis(text).some((p) => typeof p !== "string");
}

/** The words alone, for a notice, a preview or a screen reader, where the signs for bold and links would only be in the way. `codes` keeps `:rocket:`, for a place that can draw it. */
export const plainWords = (text: string, codes = false): string => tokenizeInline(text).map((t) => (t.type === "link" ? t.label + t.tail : t.type === "emoji" ? (codes ? `:${t.code}:` : "") : t.value)).join("").replace(/ {2,}/g, " ").trim();

/** The beginning of a long caption. It ends after a whole word, and never inside a link or something bold. */
export function cutCaption(text: string, most: number): string {
  if (text.length <= most) return text;
  let end = 0;
  for (const m of text.matchAll(TOKEN_RE)) { const at = m.index ?? 0; if (at >= most) break; if (at + m[0].length > most) { end = at; break; } }
  const room = end || most, word = text.slice(0, room).search(/\s\S*$/);
  return `${text.slice(0, end || (word > 0 ? word : room)).trimEnd()}…`;
}
