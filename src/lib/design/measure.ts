import { sharesOf, type Box, type Shares, type Snap, type Words } from "./compare";
import { slipsOf, type Slip } from "./css-help";
import { BASE, onlyCss, sheetOf, starterOf, type Must, type Task } from "./tasks";

/**
 * A page for a frame. Scripts never run in it (the frame's sandbox doesn't allow them), and it can only load our own pictures,
 * so a teacher can open a student's work without it doing or sending anything.
 */
export const pageOf = (html: string, css: string) => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'"><style>html{scrollbar-width:none}${BASE}</style><style>${css.replace(/<\/style/gi, "")}</style></head><body>${html.replace(/<script[\s\S]*?(<\/script>|$)/gi, "").replace(/<meta[^>]*>/gi, "")}</body></html>`;
/** Our own frames: same origin so they can be measured, and no scripts. */
export const SANDBOX = "allow-same-origin";
export const PHONE = 375;

/** Draws a page out of sight at this size and hands over its document. */
async function draw<T>(page: string, w: number, h: number, take: (doc: Document) => T): Promise<T> {
  const f = document.createElement("iframe");
  f.setAttribute("sandbox", SANDBOX); f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
  f.style.cssText = `position:fixed;left:-20000px;top:0;width:${w}px;height:${h}px;border:0;visibility:hidden;pointer-events:none`;
  try {
    await new Promise<void>((done, fail) => { const t = setTimeout(() => fail(new Error("slow")), 8000); f.onload = () => { clearTimeout(t); done(); }; f.srcdoc = page; document.body.append(f); });
    return take(f.contentDocument!);
  } finally { f.remove(); }
}

type Rgba = [number, number, number, number];
/** Any colour the browser writes, as numbers. Newer formats are drawn on a one-dot canvas to find out. */
const known = new Map<string, Rgba>();
let pen: CanvasRenderingContext2D | null = null;
function rgba(s: string): Rgba {
  const m = /^rgba?\(([\d.]+), ?([\d.]+), ?([\d.]+)(?:, ?([\d.]+))?\)$/.exec(s);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  const old = known.get(s); if (old) return old;
  pen ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  let c: Rgba = [0, 0, 0, 0];
  if (pen) { pen.clearRect(0, 0, 1, 1); pen.fillStyle = s; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; c = [d[0]!, d[1]!, d[2]!, d[3]! / 255]; }
  known.set(s, c); return c;
}
const over = (c: Rgba, under: [number, number, number]): [number, number, number] => [0, 1, 2].map((i) => c[i]! * c[3] + under[i]! * (1 - c[3])) as [number, number, number];
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** Everything a person would see: each run of words, and each box that paints something. */
export function read(doc: Document): Snap {
  const win = doc.defaultView!, words: Words[] = [], boxes: Box[] = [], w = doc.documentElement.clientWidth, h = Math.max(doc.documentElement.scrollHeight, doc.documentElement.clientHeight);
  const walk = (el: Element, under: [number, number, number], lined: boolean) => {
    const s = win.getComputedStyle(el), tag = el.tagName.toLowerCase();
    if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0 || tag === "option") return;
    const r = el.getBoundingClientRect(), bg = rgba(s.backgroundColor), solid = over(bg, under), fade = s.backgroundImage.includes("gradient"), at = { x: r.left + win.scrollX, y: r.top + win.scrollY, w: r.width, h: r.height };
    const sides = (["Top", "Right", "Bottom", "Left"] as const).map((k) => ({ w: s[`border${k}Style`] === "none" ? 0 : parseFloat(s[`border${k}Width`]) || 0, color: rgba(s[`border${k}Color`]) })).filter((b) => b.w > 0 && b.color[3] > 0.05), thick = sides.sort((a, b) => b.w - a.w)[0];
    const paints = (bg[3] > 0.05 && Math.hypot(solid[0] - under[0], solid[1] - under[1], solid[2] - under[2]) > 4) || fade || thick || s.boxShadow !== "none" || tag === "img", line = thick ? { w: thick.w, color: over(thick.color, solid) } : null;
    if (paints && r.width > 1 && r.height > 1) boxes.push({ ...at, ...(tag === "body" && { h }), tag, holds: tidy(el.textContent ?? "").slice(0, 80).toLowerCase(), bg: bg[3] > 0.05 ? solid : null, fade, radius: s.borderTopLeftRadius.endsWith("%") ? (parseFloat(s.borderTopLeftRadius) / 100) * Math.min(r.width, r.height) : parseFloat(s.borderTopLeftRadius) || 0, line, shadow: s.boxShadow !== "none", src: tag === "img" ? (el.getAttribute("src") ?? "").replace(/^.*\/design\//, "") : "" });
    const down = lined || s.textDecorationLine.includes("underline"), say = (text: string, b: DOMRect, color: string) => words.push({ text, x: b.left + win.scrollX, y: b.top + win.scrollY, w: b.width, h: b.height, color: over(rgba(color), solid), size: parseFloat(s.fontSize), weight: Number(s.fontWeight) || 400, under: down, lean: s.fontStyle !== "normal" });
    if (tag === "input" || tag === "textarea" || tag === "select") {
      const f = el as HTMLInputElement, text = tag === "select" ? tidy((el as HTMLSelectElement).selectedOptions[0]?.textContent ?? "") : tidy(f.value || f.placeholder);
      if (text) say(text, r, f.value || tag === "select" ? s.color : win.getComputedStyle(el, "::placeholder").color);
      return;
    }
    for (const n of el.childNodes) {
      if (n.nodeType === 1) walk(n as Element, solid, down);
      else if (n.nodeType === 3 && tidy(n.textContent ?? "")) { const range = doc.createRange(); range.selectNodeContents(n); const b = range.getBoundingClientRect(); if (b.width > 0) say(tidy(n.textContent!), b, s.color); }
    }
  };
  if (doc.body) walk(doc.body, [255, 255, 255], false);
  return { w, h, words, boxes };
}

/** Comments don't count as work. */
const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
/** Whether the page has each thing that was asked for. */
export const checkMust = (must: Must[], doc: Document | null, css: string) => must.map((m) => {
  let ok = false;
  try { ok = m.css ? new RegExp(m.css, "i").test(bare(css)) : Boolean(doc && doc.querySelectorAll(m.find!).length >= (m.n ?? 1)); } catch { /* a check that can't be read never blocks anyone */ }
  return { say: m.say, ok };
});

/** Both pages side by side, at every width this design is checked at. */
async function sideBySide(t: Task, html: string, css: string) {
  const views = [], sheet = t.group === "html" ? t.css : css, mine = pageOf(html, sheetOf(t, css)), target = pageOf(t.html, sheetOf(t, t.css));
  let must: { say: string; ok: boolean }[] = [];
  for (const phone of t.phone ? [false, true] : [false]) {
    const w = phone ? PHONE : t.width, [want, got] = await Promise.all([draw(target, w, t.height, read), draw(mine, w, t.height, (doc) => { if (!phone) must = checkMust(t.must, doc, sheet); return read(doc); })]);
    views.push({ want, got, phone });
  }
  return { views, must };
}
/** The page as it is when the HTML is given and the stylesheet is still empty. It never changes, so it's measured once. */
const starts = new Map<string, Shares>();
async function startOf(t: Task) {
  if (!onlyCss(t)) return null;
  const old = starts.get(t.id); if (old) return old;
  const s = starterOf(t), m = await sideBySide(t, s.html, s.css), shares = sharesOf(m.views, m.must);
  starts.set(t.id, shares); return shares;
}
export async function measure(t: Task, html: string, css: string) {
  const [now, start] = await Promise.all([sideBySide(t, html, css), startOf(t)]);
  return { ...now, start };
}
/** Lines of CSS the browser is ignoring, and why. */
export const findSlips = (t: Task, html: string, css: string): Slip[] => (t.group === "html" ? [] : slipsOf(css, (p, v) => CSS.supports(p, v), new DOMParser().parseFromString(html, "text/html")));
