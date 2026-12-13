"use client";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { langOf } from "@/lib/labs";
import { plural } from "@/lib/format";
import type { LiveLab } from "@/server/class-labs";
import Link from "./link";
import { LangMark } from "./lab-bits";
import { Avatar, Badge, cx, Empty, LinkButton, LiveDot, Panel } from "./ui";

const fetcher = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as LiveLab; };
type Student = Extract<LiveLab, { open: true }>["students"][number];

function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const ago = (at: number, now: number) => { const s = Math.max(0, Math.round((now - at) / 1000)); return s < 10 ? "just now" : s < 60 ? `${s}s ago` : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`; };

/**
 * Every student's copy of the class lab, side by side. It asks for new code every 4 seconds while the tab
 * is open, so the teacher sees typing almost as it happens without anyone pressing a button.
 */
export function LiveLabWatch({ classId, initial }: { classId: string; initial: LiveLab }) {
  const { data = initial, error } = useSWR(`/api/classes/${classId}/labs`, fetcher, { refreshInterval: 4000, fallbackData: initial, keepPreviousData: true });
  const now = useNow(5000), [who, setWho] = useState<"here" | "all">("here"), [big, setBig] = useState(false);
  if (!data.open) return <Empty title="No lab open right now" action={<LinkButton href={`/classes/${classId}/live`}>Go to the live class</LinkButton>}>Open a lab from the live class page. Each student&rsquo;s code shows up here as they type.</Empty>;
  const list = data.students.filter((s) => who === "all" || s.present || s.files), started = data.students.filter((s) => s.files).length;
  return (
    <section>
      <Panel className="mb-5 flex flex-wrap items-center gap-4 p-5">
        <LangMark lang={data.lang} />
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2"><Badge tone="danger"><LiveDot />Live</Badge>{langOf(data.lang)?.name} lab</h2>
          <p className="mt-1 text-muted">{started} of {plural(data.students.length, "student")} started{error ? ". Reconnecting" : ""}{data.task ? `. Task: ${data.task}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div role="group" aria-label="Show" className="flex rounded-xl bg-sunken p-1">{([["here", "Here today"], ["all", "Everyone"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={cx("min-h-9 rounded-lg px-3 font-medium transition-colors", who === k ? "bg-surface text-ink shadow-sm" : "text-muted")}>{label}</button>)}</div>
          <button type="button" aria-pressed={big} onClick={() => setBig(!big)} className="min-h-11 rounded-lg border border-line-strong px-3 font-medium hover:bg-sunken">{big ? "Smaller code" : "Bigger code"}</button>
        </div>
      </Panel>
      {list.length ? <ul className={cx("grid gap-4", big ? "lg:grid-cols-2" : "md:grid-cols-2 2xl:grid-cols-3")}>{list.map((s) => <li key={s.id}><Card s={s} classId={classId} labKey={data.key} now={now} big={big} /></li>)}</ul>
        : <Empty title="Nobody is here yet">Students show up as they join the live class.</Empty>}
    </section>
  );
}

function Card({ s, classId, labKey, now, big }: { s: Student; classId: string; labKey: string; now: number; big: boolean }) {
  // Lit for a few seconds after a change, so the teacher's eye goes to whoever is typing.
  const fresh = s.at !== null && now - s.at < 12_000;
  return (
    <Panel className={cx("flex h-full flex-col p-4 transition-colors duration-700", fresh && "border-brand")}>
      <div className="flex items-center gap-3">
        <Avatar name={s.name} photo={s.photo} className={cx("size-9 text-sm", !s.present && "opacity-50")} />
        <div className="min-w-0 flex-1"><p className="truncate font-medium">{s.name}</p><p className="text-sm text-muted">{s.at === null ? (s.present ? "Hasn't opened the lab yet" : "Not in class") : `${plural(s.lines, "line")}, ${plural(s.runs, "run")}, ${ago(s.at, now)}`}</p></div>
        {s.files && <Link href={`/classes/${classId}/labs/${s.id}/${labKey}`} target="_blank" className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-brand-strong hover:bg-brand-soft">Open</Link>}
      </div>
      {s.files && <div className={cx("mt-3 overflow-auto rounded-lg", big ? "max-h-[34rem]" : "max-h-72")}>{s.files.map((f) => (
        <div key={f.name}>{s.files!.length > 1 && <p className="mt-2 mb-1 font-mono text-xs text-muted">{f.name}</p>}<pre className={cx("code-block m-0", big ? "text-base" : "text-sm")}>{f.content || " "}</pre></div>
      ))}</div>}
    </Panel>
  );
}
