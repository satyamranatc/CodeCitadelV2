import { videoOf } from "./courses";

/** What teachers recommend: a post with a title, where to find it, and one line on why. Shared by the form, the cards and the server. */
export const PICKS = ["movie", "video", "book", "pdf", "link"] as const;
export type PickType = (typeof PICKS)[number];
export interface PickMeta { type: PickType; title: string; /** Always https. Empty for a movie or book without one. */ link: string; why: string }
/** `open` is on the link, and `none` shows while the filter finds nothing. */
export const PICK: Record<PickType, { name: string; many: string; example: string; open: string; none: string }> = {
  movie: { name: "Movie", many: "Movies", example: "The Imitation Game", open: "More about the movie", none: "No movies yet" },
  video: { name: "Video", many: "Videos", example: "How computers add numbers", open: "Watch the video", none: "No videos yet" },
  book: { name: "Book", many: "Books", example: "Automate the Boring Stuff with Python", open: "Find the book", none: "No books yet" },
  pdf: { name: "PDF", many: "PDFs", example: "SQL joins on one page", open: "Open the PDF", none: "No PDFs yet" },
  link: { name: "Link", many: "Links", example: "A website or tool worth knowing", open: "Open the link", none: "No links yet" },
};
export const LIMIT = { title: 120, link: 500, why: 280, heading: 80, about: 400 } as const;
/** A movie or a book can be found by its name. The others are nothing without their link. */
export const needsLink = (type: PickType) => type !== "movie" && type !== "book";

/** The address as it is saved, or null when it isn't a plain https link to a real website. "www.site.com" typed by hand is fine. */
export function cleanLink(text: string): string | null {
  const s = text.trim();
  if (!s || /\s/.test(s)) return null;
  let u: URL; try { u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : `https://${s}`); } catch { return null; }
  // A name and password in front of the site is how a link pretends to be another one.
  return u.protocol === "https:" && !u.username && !u.password && /\.[a-z][a-z\d-]+$/i.test(u.hostname) && u.href.length <= LIMIT.link ? u.href : null;
}
/** What is wrong with the link, in words for the person writing it. Empty when it is fine. */
export function linkProblem(type: PickType, link: string) {
  if (!link.trim()) return needsLink(type) ? `Add the link to the ${type === "pdf" ? "PDF" : type === "link" ? "page" : "video"}.` : "";
  return cleanLink(link) ? "" : "That link won't work. Copy the full address, starting with https://";
}
/** What a pasted link most likely is, so nobody has to choose. */
export function guessType(link: string): PickType | null {
  const url = cleanLink(link);
  return !url ? null : videoOf(url) ? "video" : /\.pdf$/i.test(new URL(url).pathname) ? "pdf" : null;
}
/** The whole recommendation in words. Saved as the post's text, so activity, reports and phone apps that don't know this kind still show all of it. */
export const wordsOf = (p: PickMeta) => [p.title, p.why, p.link].filter(Boolean).join("\n");
