import type { ReactNode } from "react";
import type { Items } from "./art-kit";
import { cx } from "./ui";

/** Drawings for the Tally notes: pages of an account book, never a copy of the Tally screen. The totals are worked out here, so they can't be typed wrong. */
export type Line = [account: string, debit: number, credit: number];
export type Side = { title: string; rows: [name: string, amount: number][] };
export interface BillData { from: string; to: string; no: string; away?: boolean; lines: [item: string, hsn: string, qty: number, rate: number, gst: number][] }
const rs = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 }), sum = (l: number[]) => Math.round(l.reduce((a, b) => a + b, 0) * 100) / 100;
export const totalOf = (s: Side) => sum(s.rows.map((r) => r[1]));

/** One entry: who is debited, who is credited, and the two totals. */
function Entry({ kind, day, rows }: { kind?: string; day?: string; rows: Line[] }) {
  const num = "num w-px py-2 pl-4 text-right whitespace-nowrap";
  return <div className="mx-auto max-w-xl">
    {(kind || day) && <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4"><span className="font-semibold">{kind}</span><span className="text-base text-muted">{day}</span></p>}
    <table className="w-full border-collapse text-base sm:text-lg"><thead><tr className="border-b border-line-strong text-left text-base text-muted"><th scope="col" className="py-1.5 font-medium">Account</th><th scope="col" className="w-px py-1.5 pl-4 text-right font-medium">Debit</th><th scope="col" className="w-px py-1.5 pl-4 text-right font-medium">Credit</th></tr></thead>
      <tbody>{rows.map(([a, d, c]) => <tr key={a} className="border-b border-line"><th scope="row" className={cx("py-2 text-left font-medium", !d && "pl-5 sm:pl-10")}>{a}</th><td className={num}>{d ? rs(d) : ""}</td><td className={num}>{c ? rs(c) : ""}</td></tr>)}</tbody>
      <tfoot><tr className="font-semibold text-brand-strong"><th scope="row" className="py-2 text-left">Total</th><td className={num}>{rs(sum(rows.map((r) => r[1])))}</td><td className={num}>{rs(sum(rows.map((r) => r[2])))}</td></tr></tfoot></table>
  </div>;
}
const List = ({ rows }: { rows: Side["rows"] }) => <ul className="grow">{rows.map(([n, v]) => <li key={n} className="flex items-baseline justify-between gap-3 py-1.5"><span>{n}</span><span className="num">{rs(v)}</span></li>)}</ul>;
/** A ledger as people draw it on paper: a big T, with what is left under it. */
const TAccounts = ({ items }: Items<{ name: string; left: Side["rows"]; right: Side["rows"] }[]>) => <div className="mx-auto grid grid-cols-1 max-w-3xl gap-x-10 gap-y-8 sm:grid-cols-2">{items.map((t) => { const left = sum(t.left.map((r) => r[1])) - sum(t.right.map((r) => r[1])); return <div key={t.name} className={cx("text-base", items.length === 1 && "sm:col-span-2 sm:mx-auto sm:w-96")}>
  <p className="border-b-2 border-brand pb-1.5 text-center text-lg font-semibold">{t.name}</p>
  <div className="grid grid-cols-2"><div className="flex flex-col border-r-2 border-brand pr-3"><p className="pt-1.5 text-sm text-muted">Debit</p><List rows={t.left} /></div><div className="flex flex-col pl-3"><p className="pt-1.5 text-sm text-muted">Credit</p><List rows={t.right} /></div></div>
  <p className="mt-2 rounded-lg bg-brand-soft px-3 py-1.5 text-center font-medium">{left === 0 ? "Nothing left" : `Left: ${rs(Math.abs(left))} ${left > 0 ? "debit" : "credit"}`}</p></div>; })}</div>;
/** Two lists that must end on the same number, such as a balance sheet. */
const Sides = ({ left, right }: { left: Side; right: Side }) => <div className="mx-auto grid grid-cols-1 max-w-3xl gap-x-10 gap-y-7 sm:grid-cols-2">{[left, right].map((s) => <div key={s.title} className="flex flex-col text-base"><p className="border-b border-line-strong pb-1.5 text-lg font-semibold">{s.title}</p><List rows={s.rows} /><p className="mt-1.5 flex justify-between gap-3 rounded-lg bg-brand px-3 py-1.5 font-semibold text-on-brand"><span>Total</span><span className="num">{rs(totalOf(s))}</span></p></div>)}</div>;
/** A GST bill on paper. */
function Bill({ from, to, no, away, lines }: BillData) {
  const val = sum(lines.map((l) => l[2] * l[3])), tax = sum(lines.map((l) => (l[2] * l[3] * l[4]) / 100)), foot: [string, number][] = [["Value of goods", val], ...(away ? [["IGST", tax] as [string, number]] : [["CGST", tax / 2] as [string, number], ["SGST", tax / 2] as [string, number]])], n = "num py-2 pl-3 text-right whitespace-nowrap";
  return <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-surface p-4 text-base sm:p-6">
    <div className="flex flex-wrap justify-between gap-x-6 gap-y-1"><p><span className="font-semibold">{from}</span></p><p className="text-muted">{no}</p></div><p className="mt-1">To: {to}</p>
    <div className="mt-3 overflow-x-auto"><table className="w-full border-collapse"><thead><tr className="border-y border-line-strong text-left text-sm text-muted"><th scope="col" className="py-1.5 font-medium">Item</th>{["HSN", "Qty", "Rate", "GST", "Value"].map((h) => <th key={h} scope="col" className="py-1.5 pl-3 text-right font-medium">{h}</th>)}</tr></thead>
      <tbody>{lines.map(([i, h, q, r, g]) => <tr key={i} className="border-b border-line"><th scope="row" className="py-2 text-left font-medium">{i}</th><td className={n}>{h}</td><td className={n}>{q}</td><td className={n}>{rs(r)}</td><td className={n}>{g ? `${g}%` : "Nil"}</td><td className={n}>{rs(q * r)}</td></tr>)}</tbody></table></div>
    <dl className="mt-3 ml-auto max-w-64 space-y-1">{foot.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="num">{rs(v)}</dd></div>)}<div className="flex justify-between gap-4 border-t border-line-strong pt-1.5 text-lg font-semibold"><dt>To pay</dt><dd className="num">₹{rs(sum([val, tax]))}</dd></div></dl>
  </div>;
}
/** Which key does what. */
const Keycaps = ({ items }: Items<[key: string, what: string][]>) => <ul className="mx-auto grid max-w-3xl gap-x-8 gap-y-3 text-base min-[480px]:grid-cols-2">{items.map(([k, w]) => <li key={k + w} className="flex items-center gap-3"><span className="flex min-w-24 shrink-0 gap-1">{k.split("+").map((p) => <kbd key={p} className="grid min-h-9 min-w-9 place-items-center rounded-lg border border-b-3 border-line-strong bg-surface px-2 font-sans font-semibold">{p}</kbd>)}</span><span>{w}</span></li>)}</ul>;

export const TALLY_ART = { entry: Entry, taccounts: TAccounts, sides: Sides, bill: Bill, keycaps: Keycaps } as unknown as Record<string, (p: object) => ReactNode>;
