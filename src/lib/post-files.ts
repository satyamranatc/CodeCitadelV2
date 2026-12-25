import { plural, youtubeId } from "./format";
import { SITE_URL } from "./site";

/** What a teacher can put on an announcement. Shared by the page and the server, so both say the same. */
export interface PostFile { id: string; kind: "photo" | "pdf" | "doc"; name: string; /** What the teacher calls it. */ title?: string; bytes: number; width?: number; height?: number }
export const MOST_FILES = 8, MOST_LINKS = 8;
/** Vercel refuses anything above 4.5 MB before our code sees it. */
export const FILE_MB = 4, FILE_MAX = FILE_MB * 1024 * 1024;
export const fileUrl = (classId: string, id: string) => `/api/classes/${classId}/files/${id}`;
export const fmtSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
export const isPdf = (f: { name: string; type: string }) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
export const isPhoto = (f: { name: string; type: string }) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|heic|avif)$/i.test(f.name);
/** Files a student saves and opens in a program of their own. A browser never opens them, so nothing in them can run here. */
const OFFICE = /\.(docx|pptx|xlsx)$/i, WRITTEN = /\.(txt|md|csv|ipynb|py|java|js|sql|c|cpp)$/i;
export const isOffice = (name: string) => OFFICE.test(name), isWritten = (name: string) => WRITTEN.test(name);
export const isDoc = (f: { name: string }) => isOffice(f.name) || isWritten(f.name);
/** "PPTX", "PY": what the end of its name says. */
export const extOf = (name: string) => name.match(/\.([a-z\d]{1,5})$/i)?.[1]!.toUpperCase() ?? "File";
/** A name without its ending, to start from when the teacher gives it one. */
export const plainName = (name: string) => name.replace(/\.[a-z\d]{1,5}$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim() || name;
/** The words of resources that were shared without any. */
export function resourcesInWords(names: string[]) {
  return `Shared ${names.length <= 2 ? names.join(" and ") : `${names[0]}, ${names[1]} and ${names.length - 2} more`}`;
}
/** The words of an announcement that has only files. They are also its title, its notification and its email. */
export function filesInWords(files: Pick<PostFile, "kind" | "name">[]) {
  const photos = files.filter((f) => f.kind === "photo").length, pdfs = files.filter((f) => f.kind !== "photo"), other = pdfs.some((f) => f.kind === "doc") ? "file" : "PDF";
  return `Shared ${[photos && (photos === 1 ? "a photo" : `${photos} photos`), pdfs.length === 1 ? pdfs[0]!.name : pdfs.length && plural(pdfs.length, other)].filter(Boolean).join(" and ")}`;
}
export interface PostLink { url: string; site: string; path: string; video: string | null; /** What the teacher calls it. */ title?: string }
const LINK = /https?:\/\/[^\s<>"]+/g;
/** Links in an announcement that get a card of their own. Our own pages don't: their names already stand in the text. */
export function linksIn(text: string, most = 4, ours = false): PostLink[] {
  const seen = new Map<string, PostLink>();
  for (const raw of text.match(LINK) ?? []) {
    const url = raw.replace(/[),.!?;:]+$/, "");
    try {
      const u = new URL(url), site = u.hostname.replace(/^www\./, "");
      if (seen.has(url) || (!ours && u.origin === new URL(SITE_URL).origin)) continue;
      let path = u.pathname; try { path = decodeURIComponent(path); } catch { /* Kept as it came. */ }
      seen.set(url, { url, site, path: path.replace(/\/$/, ""), video: /(^|\.)(youtube\.com|youtu\.be)$/.test(site) ? youtubeId(url) : null });
    } catch { /* Not an address after all. */ }
  }
  return [...seen.values()].slice(0, most);
}
/** Dropped or pasted text that is nothing but one link. */
export const onlyLink = (s: string) => (/^https?:\/\/\S+$/i.test(s.trim()) ? s.trim() : "");
