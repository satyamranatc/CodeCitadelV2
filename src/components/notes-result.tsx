import type { Grid } from "@/lib/notes-types";
import { HAND, Scribble } from "./hand";
import { cx } from "./ui";

const Says = ({ children }: { children: string }) => <p className={cx(HAND, "ml-4 flex items-end gap-2 text-lg text-brand-strong")}><Scribble className="h-6 w-7" />{children}</p>;

const isNumber = (s: string) => /^-?[\d.]+$/.test(s);
/** A result exactly as MySQL gave it. Numbers line up on the right and NULL is easy to spot. */
function Table({ g }: { g: Grid }) {
  const right = g.head.map((_, i) => g.rows.some((r) => isNumber(r[i] ?? "")) && g.rows.every((r) => isNumber(r[i] ?? "") || r[i] === "NULL"));
  return <div tabIndex={0} className="w-fit max-w-full overflow-x-auto rounded-xl border border-line bg-surface"><table className="text-[0.9375rem]"><thead><tr>{g.head.map((h, i) => <th key={i} scope="col" className={cx("border-b border-line px-4 py-2 font-medium whitespace-nowrap text-muted", right[i] ? "text-right" : "text-left")}>{h}</th>)}</tr></thead>
    <tbody>{g.rows.map((r, i) => <tr key={i} className="border-line not-last:border-b">{r.map((c, j) => <td key={j} className={cx("px-4 py-1.5 whitespace-nowrap", right[j] && "text-right", c === "NULL" && "text-muted italic")}>{c}</td>)}</tr>)}</tbody></table></div>;
}
/** What a program printed, and the last line of the error if it stopped. */
export const Printed = ({ text, error, who = "Python" }: { text?: string; error?: string; who?: string }) => <>
  {text && <div className="mt-3"><Says>{`${who} prints`}</Says><pre tabIndex={0} className="mt-2 w-fit max-w-full overflow-x-auto rounded-xl border border-line bg-surface px-4 py-3 font-mono text-[0.875rem] leading-[1.7] sm:text-[0.9375rem]">{text}</pre></div>}
  {error && <div className="mt-3"><p className="text-base text-muted">{text ? "Then it stops" : `${who} stops`}</p><p className="mt-2 rounded-xl bg-danger-soft px-4 py-3 font-mono text-[0.875rem] leading-relaxed text-danger [overflow-wrap:anywhere]">{error}</p></div>}
</>;
export const Results = ({ out, error, empty }: { out?: Grid[]; error?: string; empty?: boolean }) => <>
  {(out?.length || empty) && <div className="mt-3 space-y-3"><Says>MySQL answers</Says>{out?.map((g, i) => <Table key={i} g={g} />)}{empty && <p className="w-fit rounded-xl border border-dashed border-line-strong px-4 py-2 text-base text-muted">Empty set. Not a single row.</p>}</div>}
  {error && <div className="mt-3"><p className="text-base text-muted">MySQL refuses</p><p className="mt-2 rounded-xl bg-danger-soft px-4 py-3 font-mono text-[0.875rem] leading-relaxed text-danger [overflow-wrap:anywhere]">{error}</p></div>}
</>;
