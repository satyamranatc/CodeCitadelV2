/** The page that scripts/notes/film/make.ts photographs, picture by picture. `seek(ms)` draws one moment, always the same one. */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { SheetPicture } from "../../../src/components/sheet-picture";
import { ease, plan, type Show } from "../../../src/lib/sheet-show";

/** `at` is the place in the raw picture where the mouse goes. `near` is how many pixels of the picture's width are to be seen, and `ring` marks without a click. */
export interface ShotStep { say: string; at?: [number, number]; near?: number; ring?: boolean; still?: boolean }
export type Scene = { shot: string; src: string; cut: [number, number, number, number]; steps: ShotStep[] } | { show: Show };
export interface Film { title: string; line: string; end: string; scenes: Scene[] }

const W = 1280, STAGE = 712, OPEN = 2600, CLOSE = 3400, words = (s: string) => s.split(/\s+/).length;
const between = (a: number, b: number, p: number) => a + (b - a) * p;
interface Part { from: number; all: number; busy: number; say: string; draw: (u: number) => React.ReactNode }

function parts(film: Film): Part[] {
  let t = OPEN; const out: Part[] = [];
  const card = (big: string, small: string) => function draw(u: number) { return <div className="flex h-full flex-col items-center justify-center px-28 text-center" style={{ opacity: Math.min(1, u / 350) }}><p className="text-[104px] leading-[1.06] font-semibold text-balance text-ink" style={{ fontStretch: "114%" }}>{big}</p><p className="mt-9 text-[50px] leading-tight text-balance text-muted">{small}</p></div>; };
  out.push({ from: 0, all: OPEN, busy: 400, say: "", draw: card(film.title, film.line) });
  for (const s of film.scenes) {
    if ("show" in s) { const p = plan(s.show); for (const b of p.beats) { const all = Math.max(2600, b.all + 300); out.push({ from: t, all, busy: Math.min(all, b.move + b.run + b.type + b.act + 700), say: b.step.say, draw: (u) => <div className="flex h-full items-center justify-center"><SheetPicture show={s.show} ms={b.from + Math.min(b.all - 1, u)} planned={p} className="block max-h-[676px] w-[1130px]" /></div> }); t += all; } continue; }
    const [x0, y0, w, h] = s.cut;
    /** The part of the picture that is seen: its middle and how wide it is. Never beyond an edge. */
    const view = (p: ShotStep): [number, number, number] => { const full = Math.max(w, (h * W) / STAGE), wide = Math.min(p.near ?? (p.at ? 460 : full), full), high = (wide * STAGE) / W, [x, y] = p.at ?? [x0 + w / 2, y0 + h / 2]; return [wide >= w ? x0 + w / 2 : Math.min(x0 + w - wide / 2, Math.max(x0 + wide / 2, x)), high >= h ? y0 + h / 2 : Math.min(y0 + h - high / 2, Math.max(y0 + high / 2, y)), wide]; };
    let last = view({ say: "" }), mouse: [number, number] | undefined;
    s.steps.forEach((p, i) => {
      const a = last, z = p.still ? a : view(p), from = mouse ?? (p.at ? [p.at[0] + 90, p.at[1] + 70] as [number, number] : undefined), to = p.at ?? mouse; last = z; mouse = to; const gone = a.some((v, k) => Math.abs(v - z[k]!) > 1) ? 900 : 0, walk = p.at ? 700 : 0, all = Math.max(3000, 1100 + words(p.say) * 330);
      out.push({ from: t, all, busy: gone + walk + 650, say: p.say, draw: (u) => {
        const q = ease(u / (gone || 1)), v = a.map((n, k) => between(n, z[k]!, gone ? q : 1)) as [number, number, number], k = W / v[2], X = (x: number) => W / 2 + (x - v[0]) * k, Y = (y: number) => STAGE / 2 + (y - v[1]) * k, m = ease((u - gone) / (walk || 1)), at = from && to && [between(from[0], to[0], walk ? m : 1), between(from[1], to[1], walk ? m : 1)], hit = u - gone - walk, near = Math.min(1, Math.max(0, hit / 260));
        return <div className="relative h-full overflow-hidden" style={{ opacity: i ? 1 : Math.min(1, u / 300) }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a page for the film maker, not for the site */}
          <img src={s.src} alt="" className="absolute max-w-none" style={{ left: X(x0), top: Y(y0), width: w * k, height: h * k, boxShadow: "0 0 0 2px #e2e8f0" }} />
          {p.at && hit > 0 && <span className="absolute rounded-full" style={{ left: X(p.at[0]) - 54, top: Y(p.at[1]) - 54, width: 108, height: 108, border: "7px solid #c2410c", opacity: near, transform: `scale(${1.5 - 0.5 * ease(near)})` }} />}
          {at && !p.ring && <svg width={62} height={62} viewBox="0 0 14 18" className="absolute" style={{ left: X(at[0]) - 2, top: Y(at[1]) - 2, transform: hit > 0 && hit < 220 ? "scale(.84)" : undefined, transformOrigin: "0 0" }}><path d="M0.6 0.6V14.8L4.3 11.5 6.7 16.8 9.2 15.7 6.9 10.5H11.7Z" fill="#0f172a" stroke="#fff" strokeWidth={1} strokeLinejoin="round" /></svg>}
        </div>;
      } });
      t += all;
    });
  }
  out.push({ from: t, all: CLOSE, busy: 400, say: "", draw: card(film.end, "Now try it yourself in the practice file.") }); return out;
}

function Frame({ list, ms }: { list: Part[]; ms: number }) {
  const i = Math.max(0, list.findLastIndex((p) => ms >= p.from)), p = list[i]!, told = list.filter((x) => x.say), n = told.indexOf(p), long = p.say.length;
  return <div className="flex h-[960px] w-[1280px] flex-col overflow-hidden bg-white">
    <div style={{ height: p.say ? STAGE : 960 }} className="shrink-0">{p.draw(ms - p.from)}</div>
    {p.say && <div className="flex flex-1 flex-col justify-between border-t-2 border-line bg-sunken px-14 pt-7 pb-6">
      <p className="font-medium text-balance text-ink" style={{ fontSize: long > 96 ? 47 : 53, lineHeight: 1.18 }}>{p.say}</p>
      <div className="flex gap-2.5">{told.map((_, k) => <span key={k} className="h-2 flex-1 rounded-full" style={{ background: k <= n ? "#4f46e5" : "#d5dbe7" }} />)}</div>
    </div>}
  </div>;
}
const film = (window as unknown as { FILM: Film }).FILM, list = parts(film), root = createRoot(document.getElementById("film")!);
Object.assign(window, { all: list.at(-1)!.from + list.at(-1)!.all, says: list.map((p) => p.say).filter(Boolean), beats: list.map((p) => [p.from, p.busy, p.all]), seek: (ms: number) => flushSync(() => root.render(<Frame list={list} ms={ms} />)) });
