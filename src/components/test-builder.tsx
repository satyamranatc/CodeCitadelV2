"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fmtDate, plural } from "@/lib/format";
import { ORDERS } from "@/lib/question-bank";
import { testFromOld } from "@/server/actions/exams";
import { useAction } from "./client";
import { Button, cx, Field, Panel } from "./ui";

interface Props { exams: { id: string; title: string; subject: string; at: string }[]; pool: { exams: string[]; coding: boolean }[]; ticked: string[]; into?: { id: string; title: string } }
export function TestBuilder({ exams, pool, ticked, into }: Props) {
  const { pending, run } = useAction(), router = useRouter();
  const [from, setFrom] = useState(new Set(ticked)), [kind, setKind] = useState("all"), [subject, setSubject] = useState("");
  const subjects = [...new Set(exams.map((e) => e.subject))].sort(), shown = subject ? exams.filter((e) => e.subject === subject) : exams, fits = (q: Props["pool"][number]) => kind === "all" || q.coding === (kind === "coding");
  const size = (id: string) => pool.filter((q) => q.exams.includes(id)).length, different = pool.filter((q) => fits(q) && q.exams.some((e) => from.has(e))).length, all = pool.filter(fits).reduce((n, q) => n + q.exams.filter((e) => from.has(e)).length, 0);
  const toggle = (id: string) => setFrom((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; }), whole = shown.every((e) => from.has(e.id));
  return (
    <form className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => testFromOld({ from: [...from], count: Number(f.get("count")), kind, order: f.get("order"), title: f.get("title") ?? "", into: into?.id }), (d) => router.push(`/exams/${(d as { id: string }).id}/questions`)); }}>
      <div>
        {subjects.length > 1 && <select aria-label="Subject" className="field mb-4 sm:w-72" value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">All subjects</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select>}
        <Panel><div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2"><h2 className="text-lg">Past tests</h2><Button variant="quiet" size="sm" onClick={() => setFrom((s) => { const n = new Set(s); for (const e of shown) if (whole) n.delete(e.id); else n.add(e.id); return n; })}>{whole ? "Untick all" : "Tick all"}</Button></div>
          <ul>{shown.map((e) => <li key={e.id} className="border-t border-line first:border-0"><label className={cx("flex min-h-16 cursor-pointer items-center gap-4 px-5 py-3 hover:bg-sunken", from.has(e.id) && "bg-brand-soft")}><input type="checkbox" checked={from.has(e.id)} onChange={() => toggle(e.id)} className="size-5 shrink-0 accent-brand" /><span className="min-w-0 flex-1"><span className="block font-medium break-words">{e.title}</span><span className="block text-sm text-muted">{e.subject}, {fmtDate(e.at)}</span></span><span className="num text-sm whitespace-nowrap text-muted">{plural(size(e.id), "question")}</span></label></li>)}</ul></Panel>
      </div>
      <Panel className="space-y-5 p-5 sm:p-6 lg:sticky lg:top-9">
        <p aria-live="polite">{from.size ? <><span className="num block text-4xl font-semibold [font-stretch:112%]">{different}</span><span className="text-muted">different {different === 1 ? "question" : "questions"} in {plural(from.size, "test")}{all > different && `, after leaving out ${plural(all - different, "repeat")}`}</span></> : <span className="text-muted">Tick a test to begin.</span>}</p>
        {!into && <Field label="Name of the new test"><input className="field" name="title" required maxLength={200} placeholder="Python revision test" /></Field>}
        <div className="grid grid-cols-2 gap-4"><Field label="Questions"><input className="field" name="count" type="number" min={1} max={200} required defaultValue={20} /></Field><Field label="Type"><select className="field" value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">Both</option><option value="mcq">Multiple choice</option><option value="coding">Coding</option></select></Field></div>
        <Field label="Which ones first?"><select className="field" name="order">{Object.entries(ORDERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Button type="submit" className="w-full" disabled={pending || !different}>{into ? "Add the questions" : "Make the draft"}</Button>
        <p className="text-sm text-muted">{into ? "Questions it already has are left out." : "It starts as a draft with the settings of the newest test you ticked. You can change every question before you publish."}</p>
      </Panel>
    </form>
  );
}
