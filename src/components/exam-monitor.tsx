"use client";
import { useRef, useState } from "react";
import useSWR from "swr";
import { fmtClock, fmtTime, plural } from "@/lib/format";
import { superviseAttempt } from "@/server/actions/exams";
import type { MonitorSnapshot } from "@/server/monitor";
import { ActionButton, Modal, useAction } from "./client";
import { X } from "./icons";
import { Badge, Button, cx, Empty, Facts, Field, LinkButton, Meter, Panel } from "./ui";

type Row = MonitorSnapshot["rows"][number];
const fetcher = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as MonitorSnapshot; };
const BAND = { high: ["danger", "High"], medium: ["warn", "Medium"], low: ["neutral", "Low"] } as const;
const away = (ms: number) => (ms >= 1000 ? `, away ${ms < 60_000 ? `${Math.round(ms / 1000)}s` : fmtClock(ms)}` : "");

function Message({ examId, row }: { examId: string; row: Row }) {
  const { pending, run } = useAction();
  return <Modal title={`Message ${row.name}`} trigger={<Button size="sm" variant="secondary">Message</Button>}>{(close) => <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const text = String(new FormData(e.currentTarget).get("text")); run(() => superviseAttempt({ action: "message", examId, attemptId: row.id, text }), close); }}><Field label="Message" hint="Appears above their question within about ten seconds."><textarea name="text" required rows={3} maxLength={300} className="field" autoFocus /></Field><Button type="submit" disabled={pending}>Send message</Button></form>}</Modal>;
}

export function ExamMonitor({ examId, initial }: { examId: string; initial: MonitorSnapshot }) {
  const { data = initial, error, mutate } = useSWR(`/api/exams/${examId}/monitor`, fetcher, { refreshInterval: 5000, fallbackData: initial, keepPreviousData: true });
  const [pick, setPick] = useState<string | null>(null), top = useRef<HTMLDivElement>(null);
  // Their details open above the list, so on a phone the page goes up to them.
  const choose = (id: string) => { setPick(id); if (window.innerWidth < 1280) requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" })); };
  const { rows, now } = data, writing = rows.filter((r) => r.state !== "submitted"), chosen = rows.find((r) => r.id === pick) ?? rows[0];
  const feed = rows.flatMap((r) => r.events.filter((e) => e.weight > 0).map((e) => ({ ...e, row: r }))).sort((a, b) => b.at - a.at).slice(0, 12);
  if (!rows.length) return <Empty title="Nobody has started yet">Students appear here as soon as they start. Leave this page open.</Empty>;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><Facts items={[["Writing now", writing.length], ["Submitted", rows.length - writing.length], ["Need a look", rows.filter((r) => r.band !== "low").length]]} />
        <p className={cx("text-sm", error ? "text-danger" : "text-muted")} role="status">{error ? "Updates paused, reconnecting" : "Updates every 5 seconds"}</p></div>
      {data.monitoring === "off" && <p className="mb-6 rounded-lg bg-warn-soft px-4 py-3 text-warn">Monitoring is off for this exam. You can see progress, but no activity is recorded.</p>}
      <div ref={top} className="grid grid-cols-1 scroll-mt-28 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <Panel className="overflow-hidden"><ul>{rows.map((r) => {
          const last = r.events.findLast((e) => e.weight > 0), [tone, label] = BAND[r.band];
          return <li key={r.id} className="border-t border-line first:border-0"><button onClick={() => choose(r.id)} aria-pressed={r === chosen} className={cx("grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 text-left sm:grid-cols-[minmax(0,1.3fr)_8rem_5rem_5.5rem]", r === chosen ? cx("sm:bg-brand-soft", pick && "bg-brand-soft") : "hover:bg-sunken")}>
            <span className="min-w-0"><span className="flex items-center gap-2"><span aria-hidden className={cx("size-2.5 shrink-0 rounded-full", r.state === "online" ? "bg-brand" : r.state === "away" ? "bg-danger" : "bg-line-strong")} /><span className="truncate font-medium">{r.name}</span></span><span className="block truncate pl-4.5 text-sm text-muted">{r.state === "submitted" ? `Submitted${r.reason === "time" ? ", time ran out" : r.reason === "left" ? ", left too many times" : r.reason === "violations" ? ", alert limit reached" : ""}` : r.state === "away" ? "Not responding" : last ? `${last.label}, ${fmtTime(last.at)}` : "Working"}</span></span>
            <span className="hidden sm:block"><span className="num text-sm">{r.answered} of {r.total}</span><Meter value={(r.answered / Math.max(1, r.total)) * 100} label={`${r.answered} of ${r.total} answered`} /></span>
            <span className="num hidden text-right sm:block">{r.state === "submitted" ? (r.pending ? "To mark" : `${r.score}/${r.totalMarks}`) : fmtClock(r.deadline - now)}</span>
            <span className="text-right"><Badge tone={tone}>{label}</Badge></span></button></li>;
        })}</ul></Panel>
        {chosen && <Panel className={cx("scroll-mt-32 p-5 max-xl:order-first", !pick && "max-sm:hidden")}>
          <div className="flex items-start justify-between gap-3"><h2>{chosen.name}</h2><button type="button" onClick={() => setPick(null)} className="-mt-1.5 -mr-2 grid size-10 place-items-center rounded-lg text-muted sm:hidden"><X className="size-5" aria-hidden /><span className="sr-only">Close</span></button></div><p className="text-muted">{[chosen.roll && `Roll ${chosen.roll}`, chosen.state !== "submitted" && `on question ${chosen.current}`, `activity score ${chosen.risk} of 100`].filter(Boolean).join(", ")}</p>
          <div className="mt-4 flex flex-wrap gap-2">{chosen.state !== "submitted" ? <><Message examId={examId} row={chosen} /><ActionButton size="sm" variant="secondary" action={async () => { const r = await superviseAttempt({ action: "extend", examId, attemptId: chosen.id, minutes: 5 }); void mutate(); return r; }}>Add 5 minutes</ActionButton><ActionButton size="sm" variant="danger" confirm={{ title: `Submit for ${chosen.name}?`, body: "Their exam ends now with the answers saved so far. This can't be undone.", cta: "Submit exam" }} action={async () => { const r = await superviseAttempt({ action: "submit", examId, attemptId: chosen.id }); void mutate(); return r; }}>Submit for them</ActionButton></> : <LinkButton size="sm" variant="secondary" href={`/attempts/${chosen.id}`}>Open answers</LinkButton>}</div>
          <h3 className="mt-6 mb-2">Activity</h3>
          {chosen.events.length ? <ol className="max-h-80 overflow-y-auto">{[...chosen.events].reverse().map((e) => <li key={e.id} className="grid grid-cols-[auto_1fr] gap-3 border-t border-line py-2 first:border-0"><span className="num pt-0.5 text-sm whitespace-nowrap text-muted">{fmtTime(e.at)}</span><span className={cx(e.weight >= 10 && "font-medium")}>{e.label}{away(e.durationMs)}{e.detail && <span className="block font-mono text-sm font-normal break-all text-muted">{e.detail}</span>}</span></li>)}</ol> : <p className="text-muted">Nothing recorded.</p>}
        </Panel>}
      </div>
      {feed.length > 0 && <section className="mt-10"><h2 className="mb-3">Latest across the exam</h2><ol>{feed.map((e) => <li key={e.id} className="border-t border-line first:border-0"><button className="grid w-full grid-cols-[auto_1fr] gap-3 py-2 text-left hover:bg-sunken" onClick={() => { choose(e.row.id); if (window.innerWidth >= 1280) window.scrollTo({ top: 0 }); }}><span className="num pt-0.5 text-sm whitespace-nowrap text-muted">{fmtTime(e.at)}</span><span><span className="font-medium">{e.row.name}</span> {e.label.charAt(0).toLowerCase() + e.label.slice(1)}</span></button></li>)}</ol></section>}
      <p className="mt-8 max-w-[70ch] text-sm text-muted">Alerts are signs worth checking, not proof. A phone call or a system pop-up can trigger one too, so talk to the student before deciding. {plural(rows.length, "student")} in total.</p>
    </>
  );
}
