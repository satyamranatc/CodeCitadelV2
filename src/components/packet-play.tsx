"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cableBetween, CABLES, PLACES, wayThrough, type Place } from "@/lib/packet";
import { chime } from "./chime";
import { cx } from "./ui";
import "./packet-play.css";

const spot = Object.fromEntries(PLACES.map((p) => [p.id, p])) as Record<Place, (typeof PLACES)[number]>;
/** Each cable hangs a little, like a real one. */
const LINES = CABLES.map(([a, b]) => {
  const p = spot[a], q = spot[b], mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
  return { d: `M${p.x} ${p.y}Q${mx} ${my + 36} ${q.x} ${q.y}`, x: mx, y: my + 18, name: `${p.name} to ${q.name}` };
});
/** A block in the castle's own projection, standing on x, y. */
function Block({ w, tall, fill }: { w: number; tall: number; fill: [top: string, left: string, right: string] }) {
  const h = w * 0.568;
  return <><path d={`M${-w} ${-tall}L0 ${h - tall}V${h}L${-w} 0Z`} fill={fill[1]} /><path d={`M${w} ${-tall}L0 ${h - tall}V${h}L${w} 0Z`} fill={fill[2]} /><path d={`M0 ${-h - tall}L${w} ${-tall}L0 ${h - tall}L${-w} ${-tall}Z`} fill={fill[0]} /></>;
}
const WALL: [string, string, string] = ["var(--wt)", "var(--wl)", "var(--wr)"], GOLD: [string, string, string] = ["#fcd34d", "#f59e0b", "#d97706"];
const SPEED = 210, smooth = (t: number) => t * t * (3 - 2 * t);
const LIST = new Intl.ListFormat("en");

const onStill = (f: () => void) => { const m = matchMedia("(prefers-reduced-motion: reduce)"); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
const stillNow = () => matchMedia("(prefers-reduced-motion: reduce)").matches, no = () => false;

/**
 * A taste of the Networking course: the castle's gold block is now a packet on its way to a website. Cut a cable and it
 * finds another way. The way is also drawn and written out, so it reads the same for people who prefer less motion.
 */
export function PacketPlay() {
  const still = useSyncExternalStore(onStill, stillNow, no);
  const [cut, setCut] = useState<ReadonlySet<number>>(new Set()), [seen, setSeen] = useState(false);
  const root = useRef<SVGSVGElement>(null), packet = useRef<SVGGElement>(null);
  const trip = useRef<{ at: Place; to: Place | null; t: number; wait: number; back: boolean }>({ at: "you", to: null, t: 0, wait: 400, back: false });
  /** A sound when the packet arrives, but only for the first time after a cable was touched. */
  const listen = useRef(false);
  const way = wayThrough("you", "site", cut), used = new Set(way?.slice(1).map((p, n) => cableBetween(way[n]!, p)));

  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setSeen(Boolean(e?.isIntersecting)), { threshold: 0.2 });
    watch.observe(root.current!); return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || still) return;
    const svg = root.current!, block = packet.current!, s = trip.current;
    const lines = [...svg.querySelectorAll<SVGPathElement>("[data-line]")], sizes = lines.map((l) => l.getTotalLength());
    let frame = 0, last = performance.now();
    const put = (x: number, y: number) => block.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05); last = now;
      if (s.wait > 0) { s.wait -= dt * 1000; if (s.wait > 0) return; if (s.at === "site") { s.at = "you"; s.wait = 250; block.style.opacity = "0"; put(spot.you.x, spot.you.y - spot.you.tall); return; } }
      block.style.opacity = "1";
      if (!s.to) {
        const next = wayThrough(s.at, "site", cut)?.[1];
        // Nowhere to go: it hops on the spot until a cable is mended.
        if (!next) { put(spot[s.at].x, spot[s.at].y - spot[s.at].tall - Math.abs(Math.sin(now / 260)) * 9); return; }
        s.to = next; s.t = 0; s.back = false;
      }
      const n = cableBetween(s.at, s.to), line = lines[n]!, size = sizes[n]!;
      if (cut.has(n) && !s.back) { [s.at, s.to] = [s.to, s.at]; s.t = 1 - s.t; s.back = true; }
      s.t = Math.min(1, s.t + (dt * SPEED) / size);
      const t = smooth(s.t), p = line.getPointAtLength(size * (CABLES[n]![0] === s.at ? t : 1 - t));
      const high = spot[s.at].tall * (1 - t) + spot[s.to].tall * t;
      put(p.x, p.y - high * Math.abs(2 * t - 1) - Math.sin(t * Math.PI) * 16);
      if (s.t < 1) return;
      s.at = s.to; s.to = null; s.wait = s.at === "site" ? 900 : 120;
      if (s.at === "site" && listen.current) { listen.current = false; chime("arrive"); }
      svg.querySelector(`[data-place="${s.at}"]`)?.animate([{ transform: "none" }, { transform: `translateY(${s.at === "site" ? -10 : 5}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, still, cut]);

  const flip = (n: number) => {
    const now = new Set(cut), mended = now.delete(n); if (!mended) now.add(n);
    const open = wayThrough("you", "site", now); listen.current = Boolean(open);
    setCut(now); chime(mended ? "mend" : open ? "cut" : "stuck");
  };
  const says = !way ? "No way through. Tap a cut cable to mend it." : cut.size ? `The message still arrives, through ${LIST.format(way.slice(1, -1).map((p) => spot[p].name))}.` : "This is your message, on its way to a website. Tap a cable to cut it.";

  return (
    <div>
      <svg ref={root} viewBox="0 0 560 440" role="group" aria-label="A small internet. Each cable is a button that cuts or mends it." className="packet-play block h-auto w-full overflow-visible">
        {LINES.map((l, n) => <path key={l.name} data-line d={l.d} className={cx("cable", cut.has(n) && "is-cut", used.has(n) && "is-used")} />)}
        {PLACES.map((p) => (
          <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
            <path d="M0 -24L42 0L0 24L-42 0Z" className="fill-brand-soft" />
            <g data-place={p.id}><Block w={28} tall={p.tall} fill={WALL} />
              {p.id === "site" && [-62, -40].map((y) => <g key={y} fill="var(--gold-mark)"><path d={`M-19 ${y}l8 4.5v11l-8 -4.5z`} /><path d={`M19 ${y}l-8 4.5v11l8 -4.5z`} /></g>)}</g>
            <text y={46} textAnchor="middle" className="place-name fill-ink text-[22px] font-medium sm:text-[17px]">{p.name}</text>
          </g>
        ))}
        {LINES.map((l, n) => (
          <g key={l.name} role="button" tabIndex={0} aria-pressed={cut.has(n)} aria-label={`Cut the cable from ${l.name}`} className="cable-press" onClick={() => flip(n)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(n); } }}>
            <path d={l.d} fill="none" stroke="transparent" strokeWidth={34} pointerEvents="stroke" />
            <circle cx={l.x} cy={l.y} r={26} fill="transparent" />
            <g transform={`translate(${l.x} ${l.y})`}><g className={cx("cable-knob", cut.has(n) && "is-cut")}><circle r={10} /><path d="M-4 -4L4 4M4 -4L-4 4" /></g></g>
          </g>
        ))}
        <g ref={packet} aria-hidden className="pointer-events-none" style={{ opacity: 0 }}><Block w={12} tall={14} fill={GOLD} /></g>
      </svg>
      <div className="mt-4 flex min-h-14 items-center justify-center gap-4 text-center">
        <p aria-live="polite" className="text-balance text-muted">{says}</p>
        {cut.size > 0 && <button type="button" onClick={() => { setCut(new Set()); listen.current = true; chime("mend"); }} className="min-h-11 shrink-0 rounded-lg px-3 font-medium text-brand-strong transition-colors hover:bg-brand-soft">Mend all</button>}
      </div>
    </div>
  );
}
