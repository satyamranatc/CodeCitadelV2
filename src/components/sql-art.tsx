import { Down, Head, type Items, Svg, TONE, Txt } from "./art-kit";
import { Bubble, HAND, You } from "./hand";
import { RoadArt } from "./roadmap-art";
import { cx } from "./ui";

/** The drawings made for the SQL notes: a tiny café called Chai Corner, where everything on the menu has a face. They stand still, so nobody is hurried while reading. */
const DARK = "#1e1b4b";
type Food = "chai" | "coffee" | "cold" | "samosa" | "poha" | "cookie" | "tea";
const Smile = ({ x, y, light, sad }: { x: number; y: number; light?: boolean; sad?: boolean }) => <g className="face" fill={light ? "#fff" : DARK} stroke={light ? "#fff" : DARK}><circle cx={x - 6} cy={y} r="2.2" stroke="none" className="eye" /><circle cx={x + 6} cy={y} r="2.2" stroke="none" className="eye" /><path d={sad ? `M${x - 3.5} ${y + 7}q3.5 -3.500 7 0` : `M${x - 3.5} ${y + 4.5}q3.5 3.800 7 0`} fill="none" strokeWidth="2" strokeLinecap="round" /></g>;
const Steam = () => <path d="M24 13q-4-4 0-8M36 13q-4-4 0-8" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-brand-pale" />;
const mug = (body: string, top: string) => <><Steam /><path d="M44 27h5a7 7 0 0 1 0 14h-6" fill="none" stroke={body} strokeWidth="4.5" /><path d="M14 20h32v22a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10z" fill={body} /><ellipse cx="30" cy="20" rx="16" ry="4.2" fill={top} /></>;
const FOOD: Record<Food, React.ReactNode> = {
  chai: <>{mug("#e79b52", "#b8692a")}<Smile x={30} y={34} /></>,
  coffee: <>{mug("#8a5a3c", "#4a2c1b")}<Smile x={30} y={34} light /></>,
  tea: <>{mug("#8cc084", "#5f9a57")}<Smile x={30} y={34} /></>,
  cold: <><path d="M34 14 39 2h7" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-brand" /><path d="M15 14h30l-4 36a4 4 0 0 1-4 3.500H23a4 4 0 0 1-4-3.500z" fill="#c79a78" /><path d="M15 14h30l-1 9H16z" fill="#fff5e9" /><Smile x={30} y={35} /></>,
  samosa: <><path d="M30 8c3 0 5 2 6.500 4.500L54 43c3 5-1 10-6 10H12c-5 0-9-5-6-10l17.500-30.500C25 10 27 8 30 8z" fill="#f0b252" /><path d="M9 47q4-4 8 0t8 0 8 0 8 0 8 0" fill="none" stroke="#c9822a" strokeWidth="2.400" strokeLinecap="round" /><Smile x={30} y={33} /></>,
  poha: <><path d="M9 28c2-11 10-16 21-16s19 5 21 16z" fill="#fbd65a" /><g fill="#5f9a57"><circle cx="20" cy="21" r="2.200" /><circle cx="33" cy="17" r="2.200" /><circle cx="42" cy="23" r="2.200" /></g><path d="M5 28h50c0 14-9 24-19 25H24C14 52 5 42 5 28z" fill="#6366f1" /><Smile x={30} y={37} light /></>,
  cookie: <><circle cx="30" cy="31" r="22" fill="#dba063" /><g fill="#5b3520"><circle cx="18" cy="21" r="3.200" /><circle cx="39" cy="17" r="2.800" /><circle cx="45" cy="33" r="3" /><circle cx="17" cy="42" r="2.800" /><circle cx="36" cy="46" r="3" /></g><Smile x={30} y={30} /></>,
};
const Bite = ({ kind, className }: { kind: Food; className?: string }) => <svg viewBox="0 0 60 60" aria-hidden className={`looks ${className ?? ""}`}>{FOOD[kind]}</svg>;

/** The menu, so the reader knows the shop before meeting its data. */
const Menu = ({ items }: Items<[kind: Food, name: string, price: string][]>) => <ul className="mx-auto grid max-w-2xl grid-cols-2 gap-x-3 gap-y-6 min-[480px]:grid-cols-4">{items.map(([kind, name, price]) => <li key={name} className="text-center"><Bite kind={kind} className="mx-auto size-18 sm:size-20" /><p className="mt-1.5 text-base font-semibold">{name}</p><p className="num text-base text-muted">{price}</p></li>)}</ul>;

/** What a word of SQL says in ordinary English. */
const Sentence = ({ items }: Items<[sql: string, plain: string][]>) => <ol className="mx-auto max-w-xl space-y-2.5">{items.map(([a, b], i) => <li key={a} className={cx("grid grid-cols-1 gap-x-5 gap-y-1 rounded-2xl px-5 py-3 sm:grid-cols-[13rem_1fr] sm:items-center", TONE[i % 3])}><code className="font-mono text-[0.9375rem] font-medium whitespace-pre-wrap">{a}</code><span className={cx(HAND, "text-lg")}>{b}</span></li>)}</ol>;

/** A short talk. `boss` wants something, `you` think, and `sql` answers. */
const Talk = ({ items }: Items<["boss" | "you" | "sql", string][]>) => <div className="mx-auto max-w-2xl space-y-4">{items.map(([who, text], i) => { const right = who === "sql"; return <div key={i} className={cx("flex items-start gap-3 sm:gap-4", right && "flex-row-reverse")}>{who === "you" ? <You className="size-12 shrink-0 sm:size-16" /> : <RoadArt name={who === "boss" ? "cup" : "database"} className="size-12 shrink-0 sm:size-16" />}<Bubble right={right} tone={right ? "bg-brand-soft border-brand-pale" : who === "boss" ? "bg-gold-soft border-gold-mark/40" : "bg-surface border-line-strong"} className="max-w-[26rem] py-3!"><p className="sr-only">{who === "boss" ? "The café owner says:" : who === "you" ? "You think:" : "SQL answers:"}</p><p className={cx(who === "you" ? cx(HAND, "text-xl") : "text-base leading-relaxed")}>{text}</p></Bubble></div>; })}</div>;

/** WHERE as a gate: everybody is asked the same question, and only a yes gets in. */
const Gate = ({ ask, pass, stop }: { ask: string; pass: [Food, string][]; stop: [Food, string, string?][] }) => {
  const line = (l: [Food, string, string?][], sad?: boolean) => <ul className="flex flex-wrap justify-center gap-x-4 gap-y-3">{l.map(([k, t, why], i) => <li key={i} className={cx("w-22 text-center", sad && "opacity-55 grayscale-[0.6]")}><Bite kind={k} className="mx-auto size-13" /><p className="text-base leading-tight font-medium">{t}</p>{why && <p className="text-sm leading-tight text-muted">{why}</p>}</li>)}</ul>;
  return <div className="mx-auto max-w-2xl"><div className="mx-auto mb-5 flex max-w-md items-center gap-3 rounded-2xl bg-brand px-4 py-3 text-on-brand"><RoadArt name="robot" className="size-14 shrink-0 rounded-xl bg-white/90 p-1 dark:bg-white" /><div><p className="text-sm opacity-85">The guard asks every row</p><p className="font-mono text-[0.9375rem] font-medium">{ask}</p></div></div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><div className={cx("rounded-2xl p-4", TONE[2])}><p className={cx(HAND, "mb-3 text-center text-xl font-bold")}>Yes, come in</p>{line(pass)}</div><div className="rounded-2xl bg-sunken p-4"><p className={cx(HAND, "mb-3 text-center text-xl font-bold text-muted")}>Not today</p>{line(stop, true)}</div></div></div>;
};

/** GROUP BY as jars on a shelf: slips go in, one total is written on the label. */
const Jars = ({ items, unit = "₹" }: Items<[name: string, slips: number[], total: string][]> & { unit?: string }) => <ul className={cx("mx-auto grid max-w-2xl gap-4", items.length > 2 ? "grid-cols-1 min-[480px]:grid-cols-3" : "grid-cols-2")}>{items.map(([name, slips, total], i) => <li key={name} className="text-center"><div aria-hidden className="mx-auto h-3.5 w-3/5 rounded-t-lg bg-line-strong/70" /><div className={cx("flex min-h-36 flex-wrap content-end justify-center gap-1.5 rounded-3xl border-2 border-line-strong/50 p-3", TONE[i % 4])}>{slips.map((n, j) => <span key={j} className="num rounded-md bg-surface px-2 py-0.5 text-base shadow-[0_1px_3px_rgb(15_23_42/0.18)]" style={{ rotate: `${((j * 37 + i * 11) % 9) - 4}deg` }}>{unit}{n}</span>)}</div><p className="mt-2 font-semibold">{name}</p><p className="num text-xl font-semibold text-brand-strong">{total}</p></li>)}</ul>;

/** The long dirty sheet on the left of the story, the short answer on the right: many rows in, one number out. */
const Squeeze = ({ many, one, how }: { many: string[]; one: string; how: string }) => <div className="mx-auto flex max-w-lg flex-col items-center gap-2"><ul className="flex flex-wrap justify-center gap-1.5">{many.map((t, i) => <li key={i} className={cx("num rounded-lg px-2.5 py-1 text-base", TONE[i % 3])}>{t}</li>)}</ul><Down text={how} /><p className="num rounded-2xl bg-brand px-7 py-3 text-3xl font-semibold text-on-brand">{one}</p></div>;

/** Numbers through time, as columns. The gold line is whatever is being compared with them. */
function Months({ items, line, unit = "₹" }: Items<[string, number][]> & { line?: [string, number[]]; unit?: string }) {
  const top = Math.max(...items.map((i) => i[1]), ...(line?.[1] ?? [])), step = 320 / items.length, w = Math.min(64, step - 14), x = (i: number) => 20 + step * i + step / 2, y = (n: number) => 168 - (n / top) * 132;
  return <Svg h={line ? 226 : 200} label={`${items.map(([a, b]) => `${a}: ${unit}${b}`).join(", ")}${line ? `. ${line[0]}: ${line[1].join(", ")}` : ""}.`}><path d="M14 168H346" className="stroke-line-strong" strokeWidth={1.4} />
    {items.map(([t, n], i) => <g key={t}><rect x={x(i) - w / 2} y={y(n)} width={w} height={168 - y(n)} rx={9} className={line ? "fill-brand-pale" : "fill-brand"} /><Txt x={x(i)} y={y(n) - 8} middle bold size={12.5}>{`${unit}${n}`}</Txt><Txt x={x(i)} y={188} middle size={12.5} className="fill-muted">{t}</Txt></g>)}
    {line && <><path d={`M${line[1].map((n, i) => `${x(i)} ${y(n)}`).join("L")}`} fill="none" className="stroke-gold-mark" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />{line[1].map((n, i) => <circle key={i} cx={x(i)} cy={y(n)} r={5} className="fill-surface stroke-gold-mark" strokeWidth={3} />)}<path d="M112 211h18" className="stroke-gold-mark" strokeWidth={3} strokeLinecap="round" /><Txt x={138} y={215} size={12.5} className="fill-gold">{line[0]}</Txt></>}
  </Svg>;
}

/** Values on a ruler, with arrows to the places that have a name. */
function Ruler({ values, marks, unit = "₹", to }: { values: number[]; marks: [string, number][]; unit?: string; to: number }) {
  const x = (n: number) => 22 + (n / to) * 316, seen = new Map<number, number>();
  return <Svg h={186} label={`${values.length} values from ${unit}${Math.min(...values)} to ${unit}${Math.max(...values)}. ${marks.map(([a, b]) => `${a} is ${unit}${b}`).join(", ")}.`}><Head /><path d="M16 112H344" className="stroke-line-strong" strokeWidth={1.6} />
    {values.map((v, i) => { const up = seen.get(v) ?? 0; seen.set(v, up + 1); return <circle key={i} cx={x(v)} cy={103 - up * 13} r={5.6} className="fill-brand-mid" />; })}{[0, to / 2, to].map((n) => <g key={n}><path d={`M${x(n)} 112v5`} className="stroke-line-strong" strokeWidth={1.4} /><Txt x={x(n)} y={130} middle size={11.5} className="fill-muted">{`${unit}${n}`}</Txt></g>)}
    {marks.map(([t, n], i) => <g key={t}><path d={`M${x(n)} ${150 + i * 18}V118`} className="stroke-brand" strokeWidth={1.6} markerEnd="url(#to)" /><Txt x={x(n) + 6} y={154 + i * 18} bold size={12.5} className={i ? "fill-gold" : "fill-brand-strong"}>{`${t} ${unit}${n}`}</Txt></g>)}
  </Svg>;
}

const ROW = [["1", "5 Jan", "Asha", "Masala Chai", "2"], ["2", "5 Jan", "Ravi", "Samosa", "4"], ["3", "12 Jan", "Meera", "Filter Coffee", "1"], ["5", "18 Jan", "NULL", "Masala Chai", "1"]];
/** The parts of a table, pointed at on the café's own sheet. */
function Sheet() {
  const key = (c: string, t: string, about: string) => <li key={t} className="flex gap-3"><span aria-hidden className={cx("mt-1 size-5 shrink-0 rounded-md", c)} /><span><strong className="font-semibold">{t}</strong> <span className="text-muted">{about}</span></span></li>;
  return <div className="mx-auto max-w-2xl"><div className="overflow-x-auto"><table className="mx-auto border-separate border-spacing-1 text-base"><caption className="pb-2 text-left font-semibold">sales</caption><thead><tr>{["id", "sold_on", "customer", "item", "quantity"].map((h, i) => <th key={h} scope="col" className={cx("rounded-lg px-3 py-2 text-left font-semibold", i === 3 ? "bg-gold-soft" : "bg-sunken")}>{h}</th>)}</tr></thead><tbody>{ROW.map((r, i) => <tr key={r[0]}>{r.map((c, j) => <td key={j} className={cx("rounded-lg px-3 py-2 whitespace-nowrap", i === 1 && j === 3 ? "bg-brand text-on-brand" : i === 1 ? "bg-brand-soft" : j === 3 ? "bg-gold-soft" : "bg-sunken", c === "NULL" && "text-muted italic")}>{c}</td>)}</tr>)}</tbody></table></div>
    <ul className="mx-auto mt-6 grid grid-cols-1 max-w-xl gap-3 text-base sm:grid-cols-2">{key("bg-brand-soft", "Row:", "one sale, the second one")}{key("bg-gold-soft", "Column:", "the item of every sale")}{key("bg-brand", "Cell:", "one value, Samosa")}{key("bg-sunken outline-1 -outline-offset-1 outline-line-strong", "NULL:", "nobody told us the name")}</ul></div>;
}

/** The café's three tables and the keys that join them. */
function Tables() {
  const box = (name: string, x: number, y: number, cols: string[]) => <g key={name}><rect x={x} y={y} width={132} height={32 + cols.length * 20} rx={11} className="fill-surface stroke-line-strong" strokeWidth={1} /><path d={`M${x} ${y + 26}V${y + 11}a11 11 0 0 1 11-11h110a11 11 0 0 1 11 11v15Z`} className="fill-brand-soft" /><Txt x={x + 11} y={y + 18} bold size={13}>{name}</Txt>{cols.map((c, i) => <Txt key={c} x={x + 11} y={y + 43 + i * 20} size={13} bold={c === "id"} className={c === "id" ? "fill-brand-strong" : /_(id|by)$/.test(c) && c !== "pay_by" ? "fill-gold" : "fill-muted"}>{c}</Txt>)}</g>;
  const go = (d: string) => <path key={d} d={d} fill="none" className="stroke-brand" strokeWidth={1.8} markerEnd="url(#to)" />;
  return <><Svg h={330} label="Three tables. Each order points to one customer and one item by their ids. A customer can point to the customer who invited them."><Head />
    {box("customers", 208, 8, ["id", "name", "area", "age", "joined", "invited_by"])}{box("orders", 20, 78, ["id", "ordered_on", "customer_id", "item_id", "quantity", "pay_by", "rating"])}{box("items", 208, 184, ["id", "name", "category", "price", "cost"])}
    {go("M152 156C182 156 178 47 204 47")}{go("M152 176C182 176 178 222 204 222")}{go("M340 146C358 146 358 47 343 47")}
  </Svg><p className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1 text-base"><span className="font-semibold text-brand-strong">id: the row&rsquo;s own number</span><span className="text-gold">a number that points to another row</span></p></>;
}

const TILL = [["5 Jan", 40], ["5 Jan", 60], ["12 Jan", 40], ["18 Jan", 50]] as const;
/** A running total, with every row standing on the ones above it. */
const Till = () => <ol className="mx-auto max-w-xl space-y-3">{TILL.map(([d, n], i) => { const all = TILL.slice(0, i + 1), sum = all.reduce((t, [, x]) => t + x, 0); return <li key={i} className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-3 text-base"><span className="text-muted">{d}</span><span className="flex h-9 gap-[3px]">{all.map(([, x], j) => <span key={j} style={{ width: `${(x / 190) * 100}%` }} className={cx("num grid place-items-center rounded-md text-sm", j === i ? "bg-brand text-on-brand" : "bg-brand-soft")}>{x}</span>)}</span><strong className="num text-right font-semibold" aria-label={`${n} more makes ${sum}`}>₹{sum}</strong></li>; })}</ol>;

export const SQL_ART = { menu: Menu, sentence: Sentence, chat: Talk, gate: Gate, jars: Jars, squeeze: Squeeze, monthly: Months, ruler: Ruler, sheet: Sheet, tables: Tables, till: Till };
