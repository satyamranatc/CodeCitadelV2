import { type ReactNode, useId } from "react";
import { cellAt, letters, placeOf } from "@/lib/sheet";
import { type Beat, cellsIn, ease, numberOf, plan, type Show, type ShowChart, type State } from "@/lib/sheet-show";

const W = 360, GUTTER = 20, TOP = 17, H = 25, BAR = 30, CHART = 128;
/** The colours Excel itself gives to the parts of a formula. */
const LOOK = ["#2563eb", "#dc2626", "#9333ea", "#c2410c"];
const PAINT: Record<string, [string, string]> = { good: ["fill-[#dcf5ea] dark:fill-[#0a2c20]", "fill-[#0b7050] dark:fill-[#6ee7b7]"], bad: ["fill-danger-soft", "fill-danger"], gold: ["fill-gold-soft", "fill-gold"], soft: ["fill-brand-soft", "fill-ink"], brand: ["fill-brand", "fill-on-brand"], faint: ["fill-sunken", "fill-muted"] };
const isNumber = (s: string) => /^[-₹]{0,2}[\d.,]+%?$/.test(s), between = (a: number, b: number, p: number) => a + (b - a) * p;
const wide = (s: string) => [...s].reduce((n, c) => n + (/[mwMW@%₹]/.test(c) ? 9.4 : /[A-Z\d]/.test(c) ? 7.6 : /[il.,:;'!|j ]/.test(c) ? 3.6 : 6.6), 0);

/** The rows of one state, with the place of each. A hidden row keeps its number and has no height. */
const placesOf = (s: State) => { let y = 0; return s.cells.map((_, i) => { const at = y; if (!s.hidden.includes(i + 1)) y += H; return at; }); };

function Chart({ now, then, p, y }: { now: State; then: State; p: number; y: number }) {
  const c = now.chart ?? then.chart, old = then.chart ?? c; if (!c || !old) return null;
  const read = (s: State, k: ShowChart) => cellsIn(k.vals).filter((a) => !s.hidden.includes(placeOf(a)[0])).map((a) => { const [r, col] = placeOf(a); return numberOf(s.cells[r - 1]?.[col - 1] ?? ""); });
  const b = read(now, c), a = then.chart ? read(then, old) : b.map(() => c.kind === "column" ? old.from ?? 0 : 0), names = c.names ? cellsIn(c.names).map((n) => { const [r, col] = placeOf(n); return now.cells[r - 1]?.[col - 1] ?? ""; }) : [];
  const most = (l: number[], k: ShowChart) => k.to ?? Math.max(1, ...l) * 1.08, hi = between(then.chart ? most(a, old) : most(b, c), most(b, c), p), lo = between(old.from ?? 0, c.from ?? 0, p), v = b.map((x, i) => between(a[i] ?? 0, x, p));
  const seen = (then.chart ? 1 : p) * (now.chart ? 1 : 1 - p), x0 = 40, x1 = 352, y0 = y + CHART - 22, tall = CHART - 46, up = (n: number) => y0 - Math.max(0, Math.min(1.06, (n - lo) / (hi - lo))) * tall;
  if (c.kind === "dots") {
    const X = (n: number) => 16 + ((n - lo) / (hi - lo)) * 328, seat = new Map<number, number>(); return <g opacity={seen}><path d={`M12 ${y0}H348`} className="stroke-line-strong" strokeWidth={1.5} />{v.map((n, i) => { const k = Math.round(X(n) / 9), up2 = seat.get(k) ?? 0; seat.set(k, up2 + 1); return <circle key={i} cx={X(n)} cy={y0 - 7 - up2 * 11} r={5} className={c.hot?.includes(i) ? "fill-gold-mark" : "fill-brand"} />; })}
      {(c.marks ?? []).map(([name, n], i) => { const was = old.marks?.find(([m]) => m === name)?.[1] ?? n, at = X(between(was, n, p)); return <g key={name}><path d={`M${at} ${y0 + 3}V${y + 22 + i * 17}`} className={i ? "stroke-danger" : "stroke-brand-strong"} strokeWidth={1.8} strokeDasharray="4 3" /><text x={Math.min(Math.max(at, 44), 306)} y={y + 17 + i * 17} fontSize={12} fontWeight={600} textAnchor="middle" className={i ? "fill-danger" : "fill-brand-strong"}>{`${name} ${Math.round(between(was, n, p)).toLocaleString("en-IN")}`}</text></g>; })}</g>;
  }
  const step = (x1 - x0) / b.length, X = (i: number) => x0 + step * (i + 0.5), w = Math.min(46, step * 0.62);
  return <g opacity={seen}>
    {c.title && <text x={W / 2} y={y + 11} fontSize={12.5} fontWeight={600} textAnchor="middle" className="fill-ink">{c.title}</text>}
    {[lo, (lo + hi) / 2].map((n, i) => <g key={i}><path d={`M${x0} ${up(n)}H${x1}`} className="stroke-line" strokeWidth={1} /><text x={x0 - 5} y={up(n) + 4} fontSize={10.5} textAnchor="end" className="fill-muted">{Math.round(n).toLocaleString("en-IN")}</text></g>)}
    {c.kind === "column" ? v.map((n, i) => <g key={i}><rect x={X(i) - w / 2} y={up(n)} width={w} height={Math.max(0, y0 - up(n))} rx={3} className={c.hot?.includes(i) ? "fill-gold-mark" : "fill-brand"} /><text x={X(i)} y={up(n) - 4} fontSize={11} textAnchor="middle" className="fill-ink">{b[i] ? Math.round(n).toLocaleString("en-IN") : ""}</text></g>)
      : <><path d={v.map((n, i) => `${i ? "L" : "M"}${X(i)} ${up(n)}`).join("")} fill="none" className="stroke-brand" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />{v.map((n, i) => <circle key={i} cx={X(i)} cy={up(n)} r={3.6} className={c.hot?.includes(i) ? "fill-gold-mark" : "fill-brand"} />)}</>}
    {names.map((n, i) => <text key={i} x={X(i)} y={y0 + 14} fontSize={11} textAnchor="middle" className="fill-muted">{n}</text>)}
  </g>;
}

/** One moment of a moving sheet. 360 wide, the size of a phone. */
export function SheetPicture({ show, ms, planned = plan(show), className }: { show: Show; ms: number; planned?: ReturnType<typeof plan>; className?: string }) {
  const clip = useId(), { beats, rows, cols } = planned, b: Beat = [...beats].reverse().find((x) => ms >= x.from) ?? beats[0]!, u = ms - b.from, { step, before: A, after: Z } = b;
  const tMove = ease(u / (b.move || 1)), tRun = b.run ? (u - b.move) / b.run : 1, tType = b.type ? (u - b.move - b.run) / b.type : 1, start = b.move + b.run + b.type, tAct = b.act ? ease((u - start) / b.act) : u >= start ? 1 : 0, moving = b.move ? tMove : 1;
  // How wide each column has to be for the longest thing that is ever in it.
  const texts = Array.from({ length: cols }, (_, c) => Math.max(26, ...[beats[0]!.before, ...beats.map((x) => x.after)].flatMap((s) => s.cells.map((r) => wide(r[c] ?? "") + 13)))), sum = (l: number[]) => l.reduce((x, y) => x + y, 0), share = show.cols ?? texts, width = share.map((x) => (x / sum(share)) * (W - GUTTER - 2)), X = (c: number) => GUTTER + sum(width.slice(0, c)), size = Math.min(12.5, 12.5 * Math.min(1, ...width.map((w, i) => w / (texts[i]! - 5))));
  const hasBar = show.steps.some((s) => s.bar || s.type), hasChart = show.steps.some((s) => s.chart), lines = Math.max(0, ...show.steps.map((s) => s.list?.length ?? 0)), y0 = (hasBar ? BAR : 0) + TOP, sheet = y0 + rows * H, high = sheet + (hasChart ? CHART + 10 : 0) + (lines ? lines * 24 + 12 : 0) + 4;
  const pa = placesOf(A), pz = placesOf(Z), endA = A.cells.length * H - A.hidden.length * H, order = step.order, first = Z.cells.length - (order?.length ?? 0);
  /** Where row `i` of the finished state is right now. */
  const rowY = (i: number) => { const to = pz[i] ?? 0; let from = pa[i] ?? endA; if (step.insert) from = i < step.insert - 1 ? to : i === step.insert - 1 ? to : to - H; else if (step.cut) from = i >= step.cut - 1 ? to + H : to; return y0 + between(from, to, tAct); };
  const colFrom = (i: number, c: number) => { if (!order || i < first) return 0; if (step.cols && !step.cols.includes(letters(c + 1))) return 0; return (order[i - first]! - 1 - i) * H * (1 - tAct); };
  const box = (range: string, s = Z) => { const [a = "", e = a] = range.split(":"), [r1, c1] = placeOf(a), [r2, c2] = placeOf(e), top = s === Z ? rowY(r1 - 1) : y0 + (pa[r1 - 1] ?? 0); return { x: X(c1 - 1), y: top, w: sum(width.slice(c1 - 1, c2)), h: (r2 - r1 + 1) * H }; };
  const pulled = step.pull ? cellsIn(`${step.pull[0]}:${step.pull[1]}`) : [], sel = Z.sel ? box(step.pull?.[0] ?? Z.sel) : null, was = A.sel ? box(A.sel, A) : null, on = sel && { x: between(was?.x ?? sel.x, sel.x, moving), y: between(was?.y ?? sel.y, sel.y, moving), w: between(was?.w ?? sel.w, sel.w, moving), h: between(was?.h ?? sel.h, sel.h, moving) };
  const far = step.pull ? box(step.pull[1]) : null, reach = far && on ? { w: between(on.w, far.x + far.w - on.x, tAct), h: between(on.h, far.y + far.h - on.y, tAct) } : null;
  const over = step.run ? cellsIn(step.run.over) : [], at = Math.min(over.length - 1, Math.floor(tRun * over.length)), typing = step.type?.slice(0, Math.max(0, Math.ceil(tType * step.type.length))) ?? "";
  const running = b.run > 0 && u >= b.move && tRun < 1, marks = Object.entries({ ...(step.keep && A.marked), ...step.run?.hit }).filter(([k]) => !over.includes(k) || over.indexOf(k) <= at && u >= b.move), note = running ? marks.filter(([k]) => over.includes(k)).at(-1) : undefined;
  /** What a cell shows at this moment. */
  const textOf = (r: number, c: number) => {
    const a1 = cellAt(r + 1, c + 1), neu = Z.cells[r]?.[c] ?? "", old = order || step.insert || step.cut ? neu : A.cells[r]?.[c] ?? ""; if (neu === old) return neu;
    if (step.pull && pulled.includes(a1)) { const i = pulled.indexOf(a1); return tAct >= i / Math.max(1, pulled.length - 1) - 0.02 && tAct > 0 ? neu : old; }
    if (step.fly) { const i = step.fly.findIndex(([, to]) => to === a1); if (i >= 0) return u >= start + 700 + i * 160 ? neu : old; }
    return u >= start + (step.type ? 60 : b.act * 0.35) ? neu : old;
  };
  const pointer = on && (b.move || step.pull || step.type) ? step.pull && reach ? { x: on.x + reach.w, y: on.y + reach.h } : { x: on.x + on.w * 0.62, y: on.y + on.h * 0.72 } : null, press = b.move > 0 && u > b.move - 60 && u < b.move + 160;
  const tag = (k: string, text: string, i: number, tone = "fill-ink"): ReactNode => { const q = box(k), w = wide(text) + 15, right = q.x + q.w + w + 5 < W, x = right ? q.x + q.w + 4 : Math.max(2, q.x - w - 4), fits = right || q.x - w - 4 > 0, y = fits ? q.y + 3 : q.y - 19; return <g key={`${k}${i}`}><rect x={fits ? x : Math.min(q.x, W - w - 2)} y={y} width={w} height={19} rx={9.5} className={tone} /><text x={(fits ? x : Math.min(q.x, W - w - 2)) + w / 2} y={y + 13.5} fontSize={11.5} fontWeight={600} textAnchor="middle" className="fill-surface">{text}</text></g>; };
  const lit = { opacity: b.move ? tMove : Math.min(1, u / 300) };
  return (
    <svg viewBox={`0 0 ${W} ${high}`} role="img" aria-label={`A sheet with ${show.rows[0]!.filter(Boolean).join(", ")}. The steps are written below it.`} className={className ?? "mx-auto block w-full max-w-[34rem]"}>
      {hasBar && <g><rect x={1} y={1} width={W - 2} height={BAR - 9} rx={5} className="fill-sunken stroke-line" /><text x={9} y={15.5} fontSize={11.5} fontStyle="italic" className="fill-muted">fx</text><text x={27} y={15.5} fontSize={(step.type ?? Z.bar).length > 46 ? 9.4 : 11.8} className="fill-ink" style={{ fontFamily: "var(--font-mono, ui-monospace, monospace)", whiteSpace: "pre" }}>{step.type ? (u >= b.move + b.run ? typing : "") : Z.bar}</text></g>}
      {Array.from({ length: cols }, (_, c) => <g key={c}><rect x={X(c)} y={y0 - TOP} width={width[c]} height={TOP} className="fill-sunken stroke-line" strokeWidth={0.8} /><text x={X(c) + width[c]! / 2} y={y0 - 5} fontSize={10.5} textAnchor="middle" className="fill-muted">{letters(c + 1)}</text></g>)}
      <clipPath id={clip}><rect x={0} y={y0 - 1} width={W} height={rows * H + 3} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {Array.from({ length: Math.max(A.cells.length, Z.cells.length) }, (_, r) => {
          const gone = r >= Z.cells.length, hide = Z.hidden.includes(r + 1), hid = A.hidden.includes(r + 1), seen = gone ? 1 - tAct : hide && !hid ? 1 - tAct : hid && !hide ? tAct : hide ? 0 : step.insert === r + 1 ? tAct : 1; if (!seen) return null; const y = gone ? y0 + (pa[r] ?? 0) : rowY(r);
          return <g key={r} opacity={seen}><rect x={0} y={y} width={GUTTER} height={H} className="fill-sunken stroke-line" strokeWidth={0.8} /><text x={GUTTER / 2} y={y + 16.5} fontSize={10.5} textAnchor="middle" className={Z.hidden.length ? "fill-[#2563eb] dark:fill-[#93c5fd]" : "fill-muted"}>{r + 1}</text>
            {Array.from({ length: cols }, (_, c) => {
              const k = cellAt(r + 1, c + 1), t = gone ? A.cells[r]?.[c] ?? "" : textOf(r, c), paint = PAINT[(u >= start + b.act * 0.3 ? Z : order ? Z : A).paint[k] ?? ""], head = r === 0 && !show.plain, dy = colFrom(r, c), right = isNumber(t) || /^#/.test(t), hit = marks.some(([m]) => m === k), run = running && over[at] === k;
              return <g key={c} transform={dy ? `translate(0 ${dy})` : undefined}><rect x={X(c)} y={y} width={width[c]} height={H} className={`${run ? "fill-gold-soft" : hit ? "fill-brand-soft" : paint ? paint[0] : head ? "fill-brand-soft" : "fill-surface"} stroke-line`} strokeWidth={0.8} /><text x={right ? X(c) + width[c]! - 6 : X(c) + 6} y={y + 16.8} fontSize={size} fontWeight={head || paint === PAINT.brand ? 600 : 400} textAnchor={right ? "end" : "start"} className={paint ? paint[1] : "fill-ink"} style={{ whiteSpace: "pre" }}>{t}</text></g>;
            })}</g>;
        })}
        {Z.looks.map((k, i) => { const q = box(k); return <rect key={k} x={q.x + 1} y={q.y + 1} width={q.w - 2} height={q.h - 2} rx={2} fill={LOOK[i % 4]} fillOpacity={0.09} stroke={LOOK[i % 4]} strokeWidth={1.8} {...lit} />; })}
        {running && <rect x={box(over[at]!).x + 1} y={box(over[at]!).y + 1} width={box(over[at]!).w - 2} height={H - 2} rx={2} fill="none" className="stroke-gold-mark" strokeWidth={2.4} />}
        {on && <g><rect x={on.x + 0.5} y={on.y + 0.5} width={(reach?.w ?? on.w) - 1} height={(reach?.h ?? on.h) - 1} fill="none" stroke="#217346" strokeWidth={2.2} /><rect x={on.x + (reach?.w ?? on.w) - 4} y={on.y + (reach?.h ?? on.h) - 4} width={6} height={6} fill="#217346" className="stroke-surface" strokeWidth={1} /></g>}
      </g>
      {Object.entries(Z.tags).map(([k, t], i) => <g key={k} opacity={step.tag?.[k] ? Math.min(1, Math.max(0, (u - start) / 300)) : 1}>{tag(k, t, i)}</g>)}
      {note?.[1] ? tag(note[0], note[1], 90, "fill-brand-strong") : !running && marks.at(-1)?.[1] ? tag(marks.at(-1)![0], marks.at(-1)![1], 91, "fill-brand-strong") : null}
      {step.fly?.map(([from, to], i) => { const p = ease((u - start - i * 160) / 700); if (p <= 0 || p >= 1) return null; const f = box(from), g = box(to), t = A.cells[placeOf(from)[0] - 1]?.[placeOf(from)[1] - 1] ?? "", w = wide(t) + 13; return <g key={i} transform={`translate(${between(f.x + f.w / 2, g.x + g.w / 2, p)} ${between(f.y, g.y, p) + H / 2 - Math.sin(p * Math.PI) * 14})`}><rect x={-w / 2} y={-10} width={w} height={20} rx={6} className="fill-brand" /><text y={4.4} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-on-brand">{t}</text></g>; })}
      {hasChart && <Chart now={Z} then={A} p={tAct} y={sheet + 10} />}
      {Z.list.map((l, i) => { const lit2 = l.startsWith("*"), t = l.replace(/^\*/, ""), neu = !A.list.includes(l) && !A.list.includes(lit2 ? t : `*${t}`), y = sheet + (hasChart ? CHART + 10 : 0) + 10 + i * 24; return <g key={i} opacity={neu ? tAct : 1}><rect x={GUTTER} y={y} width={W - GUTTER - 2} height={21} rx={6} className={lit2 ? "fill-brand" : "fill-sunken"} /><text x={GUTTER + 10} y={y + 14.8} fontSize={12} fontWeight={lit2 ? 600 : 400} className={lit2 ? "fill-on-brand" : "fill-ink"}>{t}</text></g>; })}
      {step.key && <g opacity={Math.min(1, u / 200)} transform={`translate(${W / 2} ${Math.min(sheet - 26, y0 + rows * H * 0.6)}) scale(${u > 260 && u < 460 ? 0.94 : 1})`}><rect x={-(wide(step.key) + 34) / 2} y={-17} width={wide(step.key) + 34} height={35} rx={9} className="fill-ink" opacity={0.92} /><text y={6} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-surface">{step.key}</text></g>}
      {pointer && u < b.move + b.run + b.type + b.act + 500 && !step.key && <g transform={`translate(${pointer.x} ${pointer.y}) scale(${press ? 0.86 : 1})`}>{press && <circle r={9} className="fill-brand" opacity={0.25} />}<path d="M0 0V14.2L3.7 10.9 6.1 16.2 8.6 15.1 6.3 9.9H11.1Z" className="fill-ink stroke-surface" strokeWidth={1.1} strokeLinejoin="round" /></g>}
    </svg>
  );
}
