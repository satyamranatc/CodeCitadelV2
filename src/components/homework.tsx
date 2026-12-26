import type { CSSProperties, ReactNode } from "react";
import { STATE_NAME, type CellState } from "@/lib/homework";
import { fmtDateTime } from "@/lib/format";
import type { homeworkStrip, HomeworkItem, Progress } from "@/server/homework";
import { ArrowLeft, ArrowRight, Check } from "./icons";
import Link from "./link";
import { Avatar, cx, Meter, Row, List, TableWrap, td, th } from "./ui";

/** A practice room that belongs to homework gets a thin strip on top: back to the homework, how far it is, and the next question. */
export function HomeworkRoom({ strip: s, children }: { strip: Awaited<ReturnType<typeof homeworkStrip>>; children: ReactNode }) {
  if (!s) return children;
  return (
    <div style={{ "--strip": "3.5rem" } as CSSProperties}>
      <div data-shell className="mb-3 flex h-11 items-center justify-between gap-3 rounded-xl bg-brand-soft px-2 text-sm">
        <Link href={s.href} className="flex min-h-11 min-w-0 items-center gap-2 px-1.5 font-medium text-brand-strong"><ArrowLeft className="size-4.5 shrink-0" aria-hidden /><span className="truncate"><span className="sr-only">Back to homework: </span>{s.title}</span><span className="num shrink-0 font-normal text-muted">{s.done} of {s.total}</span></Link>
        {s.done === s.total ? <span className="flex shrink-0 items-center gap-1.5 px-2 font-medium text-brand-strong"><Check filled className="size-4.5" aria-hidden />All done</span> : s.next && <Link href={s.next.href} title={s.next.title} className="flex min-h-11 shrink-0 items-center gap-1.5 px-2 font-medium text-brand-strong">Next question<ArrowRight className="size-4.5" aria-hidden /></Link>}
      </div>
      {children}
    </div>
  );
}

const TICK: Partial<Record<CellState, string>> = { done: "text-brand", late: "text-gold-mark", closed: "text-danger" };
const Mark = ({ state, n }: { state: CellState; n?: number }) => TICK[state]
  ? <span title={STATE_NAME[state]} className="shrink-0"><Check filled className={cx("size-8", TICK[state])} aria-label={STATE_NAME[state]} /></span>
  : <span title={STATE_NAME[state]} className={cx("num grid size-7.5 shrink-0 place-items-center rounded-full border-2 text-sm font-medium text-muted", state === "tried" ? "border-brand" : "border-line")}><span className="sr-only">{STATE_NAME[state]}</span>{n !== undefined && <span aria-hidden>{n}</span>}</span>;

/** The questions as a student sees them, each one a way in. */
export function HomeworkList({ items, mine }: { items: HomeworkItem[]; mine?: ReturnType<Progress["of"]> }) {
  return <List>{items.map((it, i) => { const c = mine?.cells[i]; return (
    <Row key={it.key} href={it.href} lead={c ? <Mark state={c.state} n={i + 1} /> : <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-sm text-muted">{i + 1}</span>} title={it.title} sub={`${it.kind}, ${it.where}`}
      end={c && <span className={cx("text-sm", c.state === "done" ? "text-brand-strong" : c.state === "late" ? "text-warn" : c.state === "closed" ? "text-danger" : "text-muted")}>{c.state === "done" ? "Solved" : c.state === "late" ? "Solved late" : c.state === "closed" ? "Too late" : c.state === "tried" ? "Try again" : "To do"}</span>} />
  ); })}</List>;
}
export const HomeworkMeter = ({ done, total }: { done: number; total: number }) => <div><p className="mb-2"><span className="num text-2xl font-semibold">{done}</span><span className="text-muted"> of {total} solved</span></p><Meter value={total ? (done / total) * 100 : 0} label={`${done} of ${total} solved`} /></div>;

interface Person { id: string; name: string; photo?: string; grade: string; /** Finished, and the teacher hasn't given the marks yet. */ waits: boolean }
/** Every student against every question. Pressing a name opens what they wrote. */
export function HomeworkBoard({ items, people, of, chosen }: { items: HomeworkItem[]; people: Person[]; of: Progress["of"]; chosen?: string }) {
  const rows = people.map((p) => ({ ...p, ...of(p.id) })).sort((a, b) => b.done - a.done || a.name.localeCompare(b.name));
  return (
    <div>
      <TableWrap pin>
        <thead><tr><th scope="col" className={th}>Student</th><th scope="col" className={th}>Solved</th>{items.map((it, i) => <th key={it.key} scope="col" className="px-1 py-2.5 text-center text-sm font-medium text-muted"><Link href={it.href} title={it.title} className="num mx-auto grid size-8 place-items-center rounded-full hover:bg-sunken hover:text-ink"><span className="sr-only">{it.title}, </span>{i + 1}</Link></th>)}<th scope="col" className={cx(th, "text-right!")}>Marks</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id} className={cx(r.id === chosen && "bg-brand-soft")}>
            <th scope="row" className={cx(td, "text-left font-normal", r.id === chosen && "max-sm:bg-brand-soft!")}><Link scroll={false} replace href={`?student=${r.id}#answers`} className="flex min-h-9 items-center gap-2.5 font-medium hover:text-brand-strong"><Avatar name={r.name} photo={r.photo} className="size-8 text-xs max-sm:hidden" /><span className="max-w-28 truncate sm:max-w-44">{r.name}</span></Link></th>
            <td className={cx(td, "num whitespace-nowrap")}><span className={cx("font-semibold", r.all && "text-brand-strong")}>{r.done}</span><span className="text-muted"> of {r.total}</span>{r.late && <span className="block text-sm text-warn">{r.done - r.onTime} late</span>}</td>
            {r.cells.map((c, i) => <td key={items[i]!.key} className="px-1 py-2"><span className="flex justify-center"><Mark state={c.state} /></span></td>)}
            <td className={cx(td, "num text-right whitespace-nowrap")}>{r.grade || (r.waits ? <span className="font-medium text-gold">To mark</span> : <span className="text-muted">Not yet</span>)}</td>
          </tr>))}</tbody>
        <tfoot><tr className="border-t border-line text-sm text-muted"><th scope="row" className={cx(td, "text-left font-medium")}>Solved by</th><td className={td} />{items.map((it, i) => <td key={it.key} className="num px-1 py-3 text-center">{rows.filter((r) => ["done", "late"].includes(r.cells[i]!.state)).length}</td>)}<td /></tr></tfoot>
      </TableWrap>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted">{(["done", "late", "closed", "tried", "none"] as const).filter((s) => s === "done" || s === "none" || rows.some((r) => r.cells.some((c) => c.state === s))).map((s) => <li key={s} className="flex items-center gap-2"><span aria-hidden className={cx("size-3.5 rounded-full", s === "done" ? "bg-brand" : s === "late" ? "bg-gold-mark" : s === "closed" ? "bg-danger" : s === "tried" ? "border-2 border-brand" : "border-2 border-line")} />{STATE_NAME[s]}</li>)}</ul>
    </div>
  );
}

/** One student's work, question by question. */
export function HomeworkAnswers({ items, mine, code, student }: { items: HomeworkItem[]; mine: ReturnType<Progress["of"]>; code: Map<string, string>; student: string }) {
  return <ul className="divide-y divide-line">{items.map((it, i) => { const c = mine.cells[i]!, text = code.get(it.key), about = <span className="min-w-0 flex-1"><span className="block font-medium">{it.title}</span><span className="block text-sm text-muted">{c.at ? `Solved ${fmtDateTime(c.at)}, ${c.tries} ${c.tries === 1 ? "try" : "tries"}` : c.tries ? `${c.tries} ${c.tries === 1 ? "try" : "tries"}, not solved yet` : "Not started"}</span></span>; return (
    <li key={it.key}>{text ? <details><summary className="flex min-h-14 items-center gap-3 py-2"><Mark state={c.state} n={i + 1} />{about}<span className="shrink-0 text-sm font-medium text-brand-strong">See code</span></summary><pre className="code-block mb-4 max-h-96 overflow-auto">{text}</pre></details>
      : <div className="flex min-h-14 items-center gap-3 py-2"><Mark state={c.state} n={i + 1} />{about}{it.key.startsWith("design:") && c.tries > 0 && <Link href={`${it.href}?student=${student}`} className="shrink-0 py-2 text-sm font-medium text-brand-strong">See page</Link>}</div>}</li>
  ); })}</ul>;
}
