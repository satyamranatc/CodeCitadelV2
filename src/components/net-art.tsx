import { loadTime, subnet } from "@/lib/subnet";
import { type Items, Svg, TONE, Txt } from "./art-kit";
import { Glyph } from "./net-icons";
import { cx } from "./ui";

/** The drawings of the Networking notes. Nothing moves and nothing has to be pressed: notes are for reading, and can be printed. */
const Steps = ({ items, start = 1 }: { items: string[]; start?: number }) => <ol className="mx-auto mt-5 max-w-[34rem] space-y-2 text-base">{items.map((t, i) => <li key={i} className="flex gap-3"><span aria-hidden className="num grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">{i + start}</span><span>{t}</span></li>)}</ol>;

/** Who says what to whom, from top to bottom. A step from someone to themselves is something they do on their own. */
type Step = [from: number, to: number, label: string, say: string, how?: "lost" | "lock"];
export function Wire({ actors, steps }: { actors: [string, string][]; steps: Step[] }) {
  const x = (i: number) => 48 + (i * 268) / (actors.length - 1), y = (i: number) => 96 + i * 40, h = y(steps.length - 1) + 22;
  return <div><Svg h={h} label={steps.map(([a, b, l, , how]) => `${actors[a]![0]}${a === b ? "" : ` to ${actors[b]![0]}`}: ${l}${how === "lost" ? ", lost on the way" : ""}`).join(". ")}>
    {actors.map(([name, icon], i) => <g key={name}><path d={`M${x(i)} 60V${h - 4}`} className="stroke-line-strong" strokeWidth={1.2} strokeDasharray="2 5" /><rect x={x(i) - 20} y={4} width={40} height={40} rx={13} className="fill-brand-soft" /><Glyph name={icon} x={x(i)} y={24} size={22} className="text-brand-strong" /><Txt x={x(i)} y={57} middle bold size={12}>{name}</Txt></g>)}
    {steps.map(([a, b, label, , how], i) => {
      const lost = how === "lost", back = b < a, x1 = x(a), x2 = lost ? x1 + (x(b) - x1) * 0.6 : x(b) - Math.sign(x(b) - x1) * 5, yy = y(i), line = lost ? "stroke-danger" : back ? "stroke-gold-mark" : "stroke-brand", d = Math.sign(x(b) - x1);
      const no = <g><circle cx={9} cy={yy - 4} r={8} className="fill-brand-soft" /><Txt x={9} y={yy} middle bold size={10.5} className="fill-brand-strong">{i + 1}</Txt></g>;
      if (a === b) { const w = label.length * 6.3 + 20, left = Math.max(21, Math.min(357 - w, x1 - w / 2)); return <g key={i}>{no}<rect x={left} y={yy - 19} width={w} height={25} rx={12.5} className="fill-sunken stroke-line-strong" /><Txt x={left + w / 2} y={yy - 2.5} middle size={11.5}>{label}</Txt></g>; }
      return <g key={i}>{no}<path d={`M${x1} ${yy}H${x2}`} className={line} strokeWidth={1.7} />{lost ? <path d={`M${x2 - 5} ${yy - 5}l10 10m0-10-10 10`} className="stroke-danger" strokeWidth={2.4} strokeLinecap="round" /> : <path d={`M${x2 - d * 6} ${yy - 4.5}L${x2} ${yy}L${x2 - d * 6} ${yy + 4.5}`} fill="none" className={line} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />}
        <text x={(x1 + x(b)) / 2} y={yy - 7} fontSize={11.8} fontWeight={500} textAnchor="middle" className="fill-ink stroke-surface" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">{label}</text>{how === "lock" && <Glyph name="lock" x={(x1 + x(b)) / 2 - label.length * 3.1 - 10} y={yy - 11} size={12} className="text-brand-strong" />}</g>;
    })}
  </Svg><Steps items={steps.map((s) => s[3])} /></div>;
}

/** Machines and the lines between them, and below it the trips a packet can make. */
interface Route { name: string; path: string[]; say: string; stop?: boolean; back?: boolean }
export function Net({ nodes, links, zones = [], routes }: { nodes: [id: string, name: string, icon: string, x: number, y: number][]; links: [string, string, string?][]; zones?: [x: number, y: number, w: number, h: number, name: string][]; routes: Route[] }) {
  const at = new Map(nodes.map((n) => [n[0], n])), spot = (id: string): [number, number] => { const n = at.get(id)!; return [n[3], n[4]]; };
  // A zone is as high as the machines in it, with room for its name, and the map as high as what is on it.
  const areas = zones.map(([x, y, w, z, name]) => { const ys = nodes.filter((n) => n[3] >= x && n[3] <= x + w && n[4] >= y && n[4] <= y + z).map((n) => n[4]), from = Math.min(...ys) - (name ? 47 : 29); return { x, w, name, y: from, h: Math.max(...ys) + 45 - from }; }), top = Math.min(...nodes.map((n) => n[4] - 25), ...areas.map((a) => a.y - 2)), h = Math.max(...nodes.map((n) => n[4] + 40), ...areas.map((a) => a.y + a.h + 2)) - top;
  return <div><Svg h={h} label={`${nodes.map((n) => n[1]).join(", ")}.`}>
    <g transform={`translate(0 ${-top})`}>{areas.map(({ x, y, w, h: z, name }) => <g key={x}><rect x={x} y={y} width={w} height={z} rx={18} className="fill-brand-soft/50 stroke-brand-pale" strokeWidth={1.3} strokeDasharray="5 5" /><Txt x={x + 12} y={y + 17} size={11.5} bold className="fill-brand-strong">{name}</Txt></g>)}
      {links.map(([a, b, t]) => { const [x1, y1] = spot(a), [x2, y2] = spot(b); return <g key={`${a}${b}`}><path d={`M${x1} ${y1}L${x2} ${y2}`} className="stroke-brand-mid" strokeWidth={1.6} />{t && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 5} fontSize={11} textAnchor="middle" className="fill-muted stroke-surface" strokeWidth={4} paintOrder="stroke">{t}</text>}</g>; })}
      {nodes.map(([id, name, icon, x, y]) => <g key={id}><rect x={x - 19} y={y - 19} width={38} height={38} rx={12} className="fill-surface stroke-brand" strokeWidth={1.4} /><Glyph name={icon} x={x} y={y} size={21} className="text-brand-strong" /><text x={x} y={y + 33} fontSize={11.5} fontWeight={600} textAnchor="middle" className="fill-ink stroke-surface" strokeWidth={4} paintOrder="stroke">{name}</text></g>)}</g>
  </Svg><dl className="mx-auto mt-5 max-w-[34rem] space-y-2.5 text-base">{routes.map((r) => <div key={r.name} className={cx("rounded-xl px-4 py-3", r.stop ? "bg-danger-soft" : "bg-brand-soft")}><dt className="font-semibold">{r.name}</dt><dd>{r.say}</dd></div>)}</dl></div>;
}

const WRAP: [layer: string, say: string][] = [
  ["Application", "Your browser writes a letter: GET /notes. It doesn’t know anything about cables."],
  ["Transport", "TCP puts it in an envelope with port numbers and a running number. Now it is a segment."],
  ["Internet", "IP puts that in a bigger envelope with two IP addresses: from and to. Now it is a packet."],
  ["Link", "The network card adds the MAC addresses for the next stop and a check at the end. Now it is a frame."],
  ["On the wire", "The frame travels as light, radio waves or electricity. At every router the outer envelope is taken off and a new one put on."],
  ["Link", "It has arrived. The card checks whether something broke on the way, and takes off the frame."],
  ["Internet", "IP sees: yes, this address is mine. It takes off its envelope."],
  ["Transport", "TCP looks at the port, 443, and hands the content to the program that listens there."],
  ["Application", "The web server reads GET /notes, and starts writing its answer. The same thing then happens in the other direction."],
];
/** One letter, once for every layer it passes on its way down. */
export function Envelope() {
  const PARTS = [["Frame", "MAC", "bg-sunken"], ["IP", "2 IPs", "bg-gold-soft"], ["TCP", ":443", TONE[2]!]] as const;
  return <div><ol className="mx-auto max-w-[34rem] space-y-2.5">{["Application", "Transport", "Internet", "Link"].map((layer, deep) => <li key={layer} className="grid grid-cols-1 items-center gap-x-4 gap-y-1 sm:grid-cols-[6rem_1fr]"><span className="text-base font-semibold">{layer}</span><span className="flex items-stretch gap-1 text-center">{PARTS.slice(3 - deep).map(([name, text, tone]) => <span key={name} className={cx("flex-1 rounded-xl px-1 py-1.5", tone)}><span className="block text-sm font-semibold">{name}</span><span className="block font-mono text-[0.75rem]">{text}</span></span>)}<span className="flex-[2] rounded-xl bg-brand px-2 py-1.5 text-on-brand"><span className="block text-sm font-semibold">HTTP</span><span className="block font-mono text-[0.75rem]">GET /notes</span></span></span></li>)}</ol>
    <Steps items={WRAP.map(([layer, say]) => `${layer}: ${say}`)} /></div>;
}

/** Text as it goes over the line, with what each part means beside it. */
export const Lines = ({ title, rows }: { title?: string; rows: [string, string?][] }) => <div className="mx-auto max-w-3xl">{title && <p className="mb-3 font-semibold">{title}</p>}<ol className="overflow-hidden rounded-2xl border border-line">{rows.map(([code, say], i) => <li key={i} className="grid grid-cols-1 gap-x-5 border-t border-line px-4 py-2.5 transition-colors first:border-0 hover:bg-brand-soft sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] sm:px-5"><code className="font-mono text-[0.9375rem] font-medium break-words whitespace-pre-wrap text-brand-strong">{code || " "}</code>{say && <span className="text-base text-muted">{say}</span>}</li>)}</ol></div>;

/** Things that take time, under one clock. */
export function Lanes({ max, unit, lanes }: { max: number; unit: string; lanes: { name: string; note?: string; blocks: [string, number, number, number][] }[] }) {
  return <div className="mx-auto max-w-3xl"><div className="space-y-5">{lanes.map((l) => <div key={l.name}><p className="mb-1.5 flex items-baseline justify-between gap-3 text-base"><span className="font-semibold">{l.name}</span>{l.note && <span className="num text-right text-sm text-muted">{l.note}</span>}</p><div className="space-y-1 rounded-xl bg-sunken p-1.5">{rowsOf(l.blocks).map((r, i) => <div key={i} className="relative h-8">{r.map(([t, from, len, tone], j) => <span key={j} className={cx("absolute inset-y-0 grid place-items-center overflow-hidden rounded-lg px-1 text-sm font-medium whitespace-nowrap", !fits(t, len / max, 650) ? "text-transparent!" : !fits(t, len / max, 290) && "max-sm:text-transparent!", tone === 4 ? "bg-brand text-on-brand" : tone === 3 ? "bg-danger-soft text-danger" : tone === 1 ? "bg-gold-soft text-gold" : tone === 2 ? TONE[2] : "bg-brand-pale text-ink")} style={{ left: `${(from / max) * 100}%`, width: `calc(${(len / max) * 100}% - 2px)` }}>{t}</span>)}</div>)}</div>{l.blocks.some(([t, , len]) => !fits(t, len / max, 290)) && <p className="mt-1 text-sm text-muted sm:hidden">{l.blocks.filter((b) => b[0]).map((b) => b[0]).join(", ")}</p>}</div>)}</div>
    <div className="mt-3 flex items-center justify-between text-sm text-muted"><span className="num">0 {unit}</span><span className="num">{max} {unit}</span></div></div>;
}
/** Whether a block has room for its word. Where it doesn't on a phone, the words stand under the lane. */
const fits = (t: string, share: number, width: number) => t.length * 7.4 + 8 <= share * width;
/** Blocks that overlap in time go under each other. */
const rowsOf = (blocks: [string, number, number, number][]) => { const rows: (typeof blocks)[] = []; for (const b of blocks) { const free = rows.find((r) => { const last = r.at(-1)!; return last[1] + last[2] <= b[1] + 1e-6; }); if (free) free.push(b); else rows.push([b]); } return rows; };

/** Delay against speed, worked out for two kinds of page on three lines. */
export function Speed() {
  const say = (s: number) => (s < 1 ? `${Math.round(s * 1000)} ms` : s < 100 ? `${s.toFixed(1)} s` : `${(s / 60).toFixed(1)} min`), LINES = [["Normal", 100, 50], ["Wider road", 100, 500], ["Shorter road", 20, 50]] as const;
  return <div tabIndex={0} className="overflow-x-auto"><table className="mx-auto w-full max-w-xl text-base"><thead><tr className="text-left"><th scope="col" className="py-2 pr-3 font-semibold">Line</th><th scope="col" className="px-3 py-2 font-semibold">One film, 500 MB</th><th scope="col" className="px-3 py-2 font-semibold">60 files of 20 KB, one by one</th></tr></thead><tbody>{LINES.map(([name, trip, mbps]) => <tr key={name} className="border-t border-line align-top"><th scope="row" className="py-3 pr-3 text-left font-semibold">{name}<span className="num block text-sm font-normal text-muted">{trip} ms, {mbps} Mbps</span></th><td className="num px-3 py-3 text-lg font-semibold">{say(loadTime(1, 500_000, trip, mbps))}</td><td className="num px-3 py-3 text-lg font-semibold">{say(loadTime(60, 20, trip, mbps))}</td></tr>)}</tbody></table></div>;
}

/** An address as 32 switches, cut into network and device. */
export function Subnet({ ip = "192.168.10.37", prefix = 24 }: { ip?: string; prefix?: number }) {
  const s = subnet(ip, prefix)!;
  return <div className="mx-auto max-w-2xl"><p className="num mb-4 text-center font-mono text-lg font-semibold">{ip}/{prefix}</p><div className="flex flex-wrap justify-center gap-x-3 gap-y-2" aria-hidden>{[0, 1, 2, 3].map((o) => <div key={o} className="text-center"><div className="flex gap-0.5">{[...s.bits.slice(o * 8, o * 8 + 8)].map((b, i) => <span key={i} className={cx("num grid h-8 w-4 place-items-center rounded-[5px] font-mono text-sm sm:w-4.5", o * 8 + i < prefix ? "bg-brand text-on-brand" : "bg-gold-soft text-gold")}>{b}</span>)}</div><span className="num mt-1 block font-mono text-sm text-muted">{ip.split(".")[o]}</span></div>)}</div>
    <p className="mt-3 flex flex-wrap justify-center gap-x-6 text-base"><span className="text-brand-strong">{prefix} bits: the network</span><span className="text-gold">{32 - prefix} bits: the device</span></p>
    <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">{[["Subnet mask", s.mask], ["Network address", s.network], ["Broadcast", s.broadcast], ["First device", s.from], ["Last device", s.to], ["Devices", s.hosts.toLocaleString("en-IN")]].map(([a, b]) => <div key={a} className="rounded-xl bg-sunken px-3 py-2.5"><dt className="text-sm text-muted">{a}</dt><dd className="num font-mono text-[0.9375rem] font-semibold break-words">{b}</dd></div>)}</dl></div>;
}

/** Steps in their right order. */
export const Order = ({ items }: Items<string[]>) => <Steps items={items} />;

/** How many segments TCP dares to send at once, round after round. */
const ROUNDS = [1, 2, 4, 8, 16, 17, 18, 19, 20, 10, 11, 12, 13, 14, 15, 16];
export function Window() {
  const x = (i: number) => 36 + i * 20, y = (n: number) => 170 - n * 7, d = ROUNDS.map((n, i) => `${i ? "L" : "M"}${x(i)} ${y(n)}`).join("");
  return <Svg h={212} label="The number of segments sent at once: 1, 2, 4, 8, 16, then slowly up to 20. There a packet is lost, it falls to 10, and climbs slowly again."><path d="M30 14V170H348" fill="none" className="stroke-line-strong" strokeWidth={1.3} />
    <path d={`${d}L${x(15)} 170L36 170Z`} className="fill-brand-soft" /><path d={d} fill="none" className="stroke-brand" strokeWidth={2.6} strokeLinejoin="round" />{ROUNDS.map((n, i) => <circle key={i} cx={x(i)} cy={y(n)} r={i === 8 ? 5.5 : 3.2} className={i === 8 ? "fill-danger" : "fill-brand"} />)}
    <Txt x={72} y={78} middle size={11.5} bold className="fill-brand-strong">doubling</Txt><Txt x={118} y={36} middle size={11.5} bold>+1 each round</Txt><Txt x={206} y={22} size={11.5} bold className="fill-danger">lost!</Txt><Txt x={274} y={108} middle size={11.5} bold>half, then +1</Txt><Txt x={190} y={194} middle size={11.5} className="fill-muted">round trips</Txt><Txt x={4} y={10} size={11.5} className="fill-muted">segments at once</Txt></Svg>;
}

