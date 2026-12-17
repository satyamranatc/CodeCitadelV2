"use client";
import * as m from "motion/react-m";
import { useId, useState, type ReactNode } from "react";
import type { ArtName } from "@/lib/roadmaps";
import { RoadArt } from "../roadmap-art";
import { cx } from "../ui";
import { Look } from "./pointer";

/** One part of Practice: who looks after it, and something small from it to play with. */
function Toy({ art, name, about, hop, children }: { art: ArtName; name: string; about: string; hop?: boolean; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col rounded-3xl border border-line bg-surface p-5 sm:p-7">
      <div className="flex items-center gap-4"><span data-look className={cx("shrink-0", hop && "hop")}><RoadArt name={art} className="size-16 sm:size-18" /></span><div><h3 className="text-xl">{name}</h3><p className="text-muted">{about}</p></div></div>
      <div className="mt-5 flex flex-1 flex-col">{children}</div>
    </li>
  );
}
const Slider = ({ label, value, set, min, max, unit = "" }: { label: string; value: number; set: (n: number) => void; min: number; max: number; unit?: string }) => {
  const id = useId();
  return <div className="flex items-center gap-4"><label htmlFor={id} className="w-18 shrink-0">{label}</label><input id={id} type="range" className="toy-range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} /><span className="num w-12 shrink-0 text-right font-mono text-sm">{value}{unit}</span></div>;
};

function Stars({ count }: { count: number }) {
  const [n, setN] = useState(4);
  return (
    <Toy art="snake" name="Programs" about={`${count} problems, in Python, Java, C, C++ and JavaScript`}>
      <pre className="code-block">{"for row in range(1, "}<strong className="text-brand-strong">{n + 1}</strong>{"):\n    print(\"* \" * row)"}</pre>
      <div role="img" aria-label={`A triangle of stars, ${n} rows high`} className="my-4 grid h-40 content-center justify-items-start gap-0.5 self-center text-gold-mark">
        {Array.from({ length: n }, (_, r) => <span key={r} className="flex gap-1.5 text-xl leading-none">{Array.from({ length: r + 1 }, (_, c) => <span key={c} className="animate-[pop_260ms_ease-out_backwards] motion-reduce:animate-none" style={{ animationDelay: `${(r + c) * 22}ms` }}>★</span>)}</span>)}
      </div>
      <div className="mt-auto"><Slider label="Rows" value={n} set={setN} min={1} max={7} /></div>
    </Toy>
  );
}

const WANT = { round: 22, wide: 34 };
function Match({ count }: { count: number }) {
  const [round, setRound] = useState(4), [wide, setWide] = useState(14), off = Math.abs(round - WANT.round) / 2 + Math.abs(wide - WANT.wide) / 2.5, points = Math.max(0, Math.round(10 - off)), done = points === 10;
  const button = (r: number, w: number) => <span className="grid h-11 place-items-center bg-brand font-medium text-on-brand" style={{ borderRadius: r, paddingInline: w }}>Join</span>;
  return (
    <Toy art="palette" name="Web design" about={`${count} designs to copy with HTML and CSS`} hop={done}>
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line text-center">
        {([["The design", WANT.round, WANT.wide], ["Yours", round, wide]] as const).map(([t, r, w]) => <div key={t} className="grid justify-items-center gap-3 bg-sunken px-2 pt-3 pb-6 first:border-r first:border-line"><span className="text-sm text-muted">{t}</span>{button(r, w)}</div>)}
      </div>
      <p className="num my-4 text-center text-lg" aria-live="polite"><strong className="text-3xl font-semibold">{points}</strong> out of 10{done && <span className="text-gold">. A perfect match.</span>}</p>
      <div className="mt-auto"><Slider label="Corners" value={round} set={setRound} min={0} max={24} unit="px" /><Slider label="Width" value={wide} set={setWide} min={8} max={44} unit="px" /></div>
    </Toy>
  );
}

const ROWS = [{ name: "Aarav", city: "Indore", marks: 82 }, { name: "Diya", city: "Bhopal", marks: 91 }, { name: "Kabir", city: "Indore", marks: 64 }, { name: "Meera", city: "Ujjain", marks: 88 }];
const ASKS = [["Everyone", "", () => true], ["From Indore", "\nWHERE city = 'Indore'", (r: (typeof ROWS)[0]) => r.city === "Indore"], ["Above 80", "\nWHERE marks > 80", (r: (typeof ROWS)[0]) => r.marks > 80]] as const;
function Query({ levels }: { levels: number }) {
  const [at, setAt] = useState(0), [best, setBest] = useState(false), [, where, keep] = ASKS[at]!, rows = ROWS.filter(keep).sort((a, b) => (best ? b.marks - a.marks : 0));
  const chip = (on: boolean) => cx("min-h-11 rounded-full px-4 font-medium transition-colors", on ? "bg-brand text-on-brand" : "bg-sunken hover:bg-brand-soft");
  return (
    <Toy art="database" name="SQL" about={`${levels} levels, from your first table to reports`}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Ask for">{ASKS.map(([name], i) => <button key={name} type="button" aria-pressed={at === i} onClick={() => setAt(i)} className={chip(at === i)}>{name}</button>)}<button type="button" aria-pressed={best} onClick={() => setBest(!best)} className={chip(best)}>Best first</button></div>
      <pre className="code-block mt-4 min-h-31">{`SELECT name, city, marks\nFROM students${where}${best ? "\nORDER BY marks DESC" : ""};`}</pre>
      <ul className="mt-4 grid h-47 content-start gap-1.5" aria-live="polite">{rows.map((r) => <m.li layout key={r.name} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 32 }} className="grid h-10 grid-cols-[1fr_1fr_auto] items-center rounded-xl bg-brand-soft px-4"><span className="font-medium">{r.name}</span><span className="text-muted">{r.city}</span><span className="num font-semibold">{r.marks}</span></m.li>)}</ul>
    </Toy>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
function Bars({ levels }: { levels: number }) {
  const [v, setV] = useState([35, 60, 45, 80, 55]), mean = v.reduce((a, b) => a + b, 0) / v.length, top = v.indexOf(Math.max(...v));
  return (
    <Toy art="panda" name="Python for data" about={`${levels} levels of pandas, NumPy and charts`}>
      <p className="text-muted">Minutes of practice. Pull a bar up or down.</p>
      <div className="relative mt-4 grid h-44 grid-cols-5 gap-2.5 rounded-2xl bg-sunken px-4 pt-3 sm:gap-4">
        {v.map((n, i) => <div key={i} className="relative"><input type="range" className="bar-range" min={5} max={100} value={n} aria-label={`${DAYS[i]}, minutes`} onChange={(e) => setV(v.map((x, j) => (i === j ? Number(e.target.value) : x)))} /><span aria-hidden className={cx("bar pointer-events-none absolute inset-x-0 bottom-0 grid justify-items-center rounded-t-xl pt-1.5 transition-colors", i === top ? "bg-gold-mark text-[#2b1a00]" : "bg-brand text-on-brand")} style={{ height: `${n}%` }}><span className="h-1 w-5 rounded-full bg-current opacity-50" /></span></div>)}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-ink/60 transition-[bottom] duration-150" style={{ bottom: `${mean * ((176 - 12) / 176)}%` }} />
      </div>
      <div aria-hidden className="mt-1.5 grid grid-cols-5 gap-2.5 px-4 text-center text-sm text-muted sm:gap-4">{DAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <pre className="code-block mt-4 whitespace-pre-wrap">{'df["minutes"].mean()\n'}<output className="num font-semibold text-brand-strong">{mean.toFixed(1)}</output>{`\ndf["day"][df["minutes"].idxmax()]\n`}<output className="font-semibold text-gold">{`'${DAYS[top]}'`}</output></pre>
    </Toy>
  );
}

export function Toys({ problems, designs, sql, python }: { problems: number; designs: number; sql: number; python: number }) {
  return <Look><ul className="grid gap-4 sm:gap-5 md:grid-cols-2"><Stars count={problems} /><Match count={designs} /><Query levels={sql} /><Bars levels={python} /></ul></Look>;
}
