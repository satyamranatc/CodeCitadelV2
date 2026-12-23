import { plural, youtubeId } from "./format";
import { SITE_URL } from "./site";

/** What a teacher can put on an announcement. Shared by the page and the server, so both say the same. */
export interface PostFile { id: string; kind: "photo" | "pdf"; name: string; bytes: number; width?: number; height?: number }
export const MOST_FILES = 8;
/** Vercel refuses anything above 4.5 MB before our code sees it. */
export const FILE_MB = 4, FILE_MAX = FILE_MB * 1024 * 1024;
export const fileUrl = (classId: string, id: string) => `/api/classes/${classId}/files/${id}`;
export const fmtSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
export const isPdf = (f: { name: string; type: string }) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
export const isPhoto = (f: { name: string; type: string }) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|heic|avif)$/i.test(f.name);
/** The words of an announcement that has only files. They are also its title, its notification and its email. */
export function filesInWords(files: Pick<PostFile, "kind" | "name">[]) {
  const photos = files.filter((f) => f.kind === "photo").length, pdfs = files.filter((f) => f.kind === "pdf");
  return `Shared ${[photos && (photos === 1 ? "a photo" : `${photos} photos`), pdfs.length === 1 ? pdfs[0]!.name : pdfs.length && plural(pdfs.length, "PDF")].filter(Boolean).join(" and ")}`;
}
export interface PostLink { url: string; site: string; path: string; video: string | null }
const LINK = /https?:\/\/[^\s<>"]+/g;
/** Links in an announcement that get a card of their own. Our own pages don't: their names already stand in the text. */
export function linksIn(text: string, most = 4): PostLink[] {
  const seen = new Map<string, PostLink>();
  for (const raw of text.match(LINK) ?? []) {
    const url = raw.replace(/[),.!?;:]+$/, "");
    try {
      const u = new URL(url), site = u.hostname.replace(/^www\./, "");
      if (seen.has(url) || u.origin === new URL(SITE_URL).origin) continue;
      let path = u.pathname; try { path = decodeURIComponent(path); } catch { /* Kept as it came. */ }
      seen.set(url, { url, site, path: path.replace(/\/$/, ""), video: /(^|\.)(youtube\.com|youtu\.be)$/.test(site) ? youtubeId(url) : null });
    } catch { /* Not an address after all. */ }
  }
  return [...seen.values()].slice(0, most);
}
/** Dropped or pasted text that is nothing but one link. */
export const onlyLink = (s: string) => (/^https?:\/\/\S+$/i.test(s.trim()) ? s.trim() : "");
