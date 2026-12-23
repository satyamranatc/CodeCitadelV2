/** How the chapters of the notes look for one reader. Kept in this browser, and written on <html> so that CSS does the rest. */
export const LOOK_KEY = "codecitadel:notes:look";
export const PARTS = ["font", "size", "gap", "page"] as const;
export type Part = (typeof PARTS)[number];
export type Look = Record<Part, string>;
/** An empty word is the normal look, so somebody who never changed anything has nothing stored. */
export const NORMAL: Look = { font: "", size: "", gap: "", page: "" };
export const FONTS = [["", "Normal"], ["book", "Book"], ["clear", "Clear"], ["hand", "By hand"]] as const;
export const GAPS = [["", "Normal"], ["airy", "Roomy"]] as const;
/** The sizes that `zoom` in globals.css knows, smallest first. */
export const SIZES = [["s", 90], ["", 100], ["l", 112], ["xl", 125], ["xxl", 140]] as const;
const KNOWN: Record<Part, readonly string[]> = { font: FONTS.map((x) => x[0]), size: SIZES.map((x) => x[0]), gap: GAPS.map((x) => x[0]), page: ["", "paper"] };
/** Whatever was stored, only looks we know come back. */
export function lookFrom(raw: string | null): Look {
  let got: Partial<Look> | null = null; try { got = JSON.parse(raw ?? "null") as Partial<Look> | null; } catch { /* Not ours. */ }
  return Object.fromEntries(PARTS.map((p) => [p, KNOWN[p].includes(got?.[p] ?? "") ? got?.[p] ?? "" : ""])) as Look;
}
/** One size up or down, stopping at the ends. */
export const nextSize = (size: string, by: 1 | -1) => SIZES[Math.min(SIZES.length - 1, Math.max(0, SIZES.findIndex((x) => x[0] === size) + by))]![0];
/** Runs before the first paint, so a chapter never jumps from one look to another. */
export const LOOK_SCRIPT = `try{var l=JSON.parse(localStorage.getItem(${JSON.stringify(LOOK_KEY)})||"{}"),h=document.documentElement;${JSON.stringify(PARTS)}.forEach(function(p){if(l[p])h.setAttribute("data-look-"+p,l[p])})}catch(e){}`;
