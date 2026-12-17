"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { plural } from "@/lib/format";
import { copyFromBank } from "@/server/actions/exams";
import { useAction } from "./client";
import { Badge, Button, Panel } from "./ui";
export interface BankRow { id: string; text: string; code?: string; from: string[]; coding: boolean; marks: number; difficulty: string; answer: string }
export function QuestionPicker({ rows, exams, target }: { rows: BankRow[]; exams: { id: string; title: string }[]; target: string }) {
  const { pending, run } = useAction(); const router = useRouter();
  const [picked, setPicked] = useState<Set<string>>(new Set()), [examId, setExam] = useState(target);
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  return (
    <><Panel><ul>{rows.map((r) => <li key={r.id} className="border-t border-line first:border-0"><label className="flex cursor-pointer gap-4 px-5 py-4 hover:bg-sunken"><input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} className="mt-1 size-4.5 shrink-0 accent-brand" /><span className="min-w-0 flex-1"><span className="line-clamp-3 font-medium whitespace-pre-line">{r.text}</span>{r.code && <code className="mt-2 line-clamp-4 rounded-lg bg-sunken px-3 py-2 text-sm whitespace-pre-wrap">{r.code}</code>}{r.answer && <span className="mt-1 block text-sm text-muted">Answer: {r.answer}</span>}<span className="block text-sm text-muted">{[r.difficulty, plural(r.marks, "mark"), `from ${r.from[0]}`].join(", ")}{r.from.length > 1 && <span className="font-medium text-brand-strong" title={r.from.join(", ")}> and {plural(r.from.length - 1, "other test")}</span>}</span></span>{r.coding && <span><Badge>Coding</Badge></span>}</label></li>)}</ul></Panel>
      <div className="sticky bottom-20 mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-line-strong bg-surface p-3 lg:bottom-4"><span className="num px-2 font-medium">{picked.size} selected</span><select aria-label="Copy to exam" className="field w-auto min-w-0 flex-1 sm:max-w-72" value={examId} onChange={(e) => setExam(e.target.value)}><option value="">Choose an exam</option>{exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select><Button disabled={pending || !picked.size || !examId} onClick={() => run(() => copyFromBank({ examId, questionIds: [...picked] }), () => router.push(`/exams/${examId}/questions`))}>Copy to exam</Button></div></>
  );
}
