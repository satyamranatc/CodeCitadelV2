"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import useSWR from "swr";
import { colorLines, type Kind } from "@/lib/code-color";
import { plural } from "@/lib/format";
import { countLines, LANGS, langOf, type LabFile } from "@/lib/labs";
import { closeLiveLab, openLiveLab } from "@/server/actions/live";
import type { LiveRoom } from "@/server/live";
import type { LiveCode } from "@/server/live-lab";
import { ActionButton, CopyButton, useAction } from "./client";
import { ChevronLeft, ChevronRight, Code2, Grid, Hand } from "./icons";
import { useLiveVideo } from "./live-dock-store";
import { LabRoom } from "./lab";
import { LangMark } from "./lab-bits";
import { RoadArt } from "./roadmap-art";
import { Avatar, Button, cx, Empty, Field, LiveDot, Panel } from "./ui";
import type { Peers } from "./use-peers";
import type { Meet } from "./live-room";

/** Everyone's latest code in one lab, by person. A student only ever receives the teacher's. */
export interface Shared { key: string; by: Record<string, LiveCode> }
type Lab = NonNullable<LiveRoom["lab"]>;
type Student = LiveRoom["roster"][number];
interface Mine { key: string; files: LabFile[]; saved: boolean; today: number }

/** How often code is saved while typing. Whoever is connected directly has already seen it, so then the server only needs an occasional copy. */
const TEACHER_PACE = 500, STUDENT_PACE = 1200, RELAXED_PACE = 4000, TYPING_MS = 5000;

function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const ago = (at: number, now: number) => { const s = Math.max(0, Math.round((now - at) / 1000)); return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`; };

export function LabTab({ room, classId, meet, me, canTeach, shared, peers, shown, refresh }: { room: LiveRoom; classId: string; /** In a meeting people come as they are: some have no account, and so no Labs of their own. */ meet?: Meet; me: string; canTeach: boolean; shared: Shared | null; peers: Peers; shown: boolean; refresh: () => void }) {
  // The editor loads the first time the tab is opened, then stays, so going to Class and back keeps everything.
  const [opened, setOpened] = useState(shown);
  if (shown && !opened) setOpened(true);
  const lab = room.lab;
  if (!lab) return <div className="h-full overflow-y-auto px-4 py-8"><div className={cx("mx-auto", canTeach ? "max-w-3xl" : "max-w-xl")}>{canTeach ? <OpenLab classId={classId} meeting={Boolean(meet)} here={room.presentCount} refresh={refresh} /> : <Empty title="The lab isn’t open yet">When your teacher opens it, their code shows up here as they type, next to an editor of your own.</Empty>}</div></div>;
  const by = shared?.key === lab.key ? shared.by : {};
  return canTeach ? <TeacherLab key={lab.key} lab={lab} meeting={Boolean(meet)} classId={classId} me={me} roster={room.roster} by={by} peers={peers} opened={opened} refresh={refresh} /> : <StudentLab key={lab.key} lab={lab} guest={meet?.guest} classId={classId} code={by[lab.by]} peers={peers} opened={opened} />;
}

function OpenLab({ classId, meeting, here, refresh }: { classId: string; meeting: boolean; here: number; refresh: () => void }) {
  const { pending, run } = useAction(), [lang, setLang] = useState("python"), [task, setTask] = useState("");
  return (
    <Panel className="rounded-3xl! p-6 sm:p-8"><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => openLiveLab({ id: classId, lang, task }), refresh); }}>
      <div className="flex items-center gap-5"><RoadArt name="editor" className="size-24 shrink-0 max-sm:hidden" /><div><h2>{meeting ? "Open a lab for everybody" : "Open a lab for the class"}</h2><p className="mt-1 text-muted">Everyone sees your code as you type it, and writes in an editor of their own. You can look at {meeting ? "anybody’s" : "any student’s"} code while they work.</p></div></div>
      <fieldset><legend className="mb-2 font-medium">Language</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">{LANGS.map((l) => (
        <label key={l.key} className="flex min-h-13 cursor-pointer items-center gap-2.5 rounded-xl border border-line px-2.5 py-2 transition-colors hover:border-line-strong has-checked:border-brand has-checked:bg-brand-soft has-checked:ring-1 has-checked:ring-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"><input type="radio" name="lab-lang" className="sr-only" checked={lang === l.key} onChange={() => setLang(l.key)} /><LangMark lang={l.key} className="size-8 text-xs" /><span className="truncate font-medium">{l.name}</span></label>
      ))}</div></fieldset>
      <Field label="Task (optional)"><textarea className="field" rows={2} maxLength={1000} placeholder="e.g. Ask for two numbers and print the larger one" value={task} onChange={(e) => setTask(e.target.value)} /></Field>
      <div className="flex flex-wrap items-center gap-4"><Button type="submit" className="max-sm:w-full" disabled={pending}>Open {langOf(lang)?.name} lab</Button><p className="text-sm text-muted">{meeting ? here ? `Opens for ${plural(here, "person", "people")} here now` : "People get it as they join" : here ? `Opens for ${plural(here, "student")} in class now` : "Students get it as they join"}</p></div>
    </form></Panel>
  );
}

/** This person's own editor, with what they had written before if they are coming back. */
function MyEditor({ lab, classId, pace, push, name, guest }: { guest?: boolean | undefined; lab: Lab; classId: string; pace: number; push: Peers["push"]; name: string }) {
  // Read when it is needed: a new pace must not reload the editor.
  const latest = useRef(pace);
  useEffect(() => { latest.current = pace; }, [pace]);
  const paceNow = useCallback(() => latest.current, []);
  const { data, error, mutate } = useSWR(`/api/live/${classId}/code#${lab.key}`, async (url: string) => {
    const r = await fetch(url.split("#")[0]!), body = (await r.json()) as Mine & { message?: string };
    if (!r.ok) throw new Error(body.message);
    return body;
  }, { revalidateOnFocus: false, revalidateOnReconnect: false, revalidateIfStale: false });
  if (error && !data) return <div className="grid h-full place-content-center gap-4 rounded-2xl border border-line bg-surface p-6 text-center"><p>{(error as Error).message || "Your editor didn’t open. Check your internet."}</p><Button className="mx-auto" onClick={() => void mutate()}>Try again</Button></div>;
  if (data?.key !== lab.key) return <div role="status" className="grid h-full place-content-center rounded-2xl border border-line bg-surface text-muted">Opening your editor</div>;
  return <LabRoom live={{ classId, pace: paceNow, name, push, ...(guest && { guest }) }} start={{ id: lab.key, title: name, lang: lab.lang, files: data.files, task: lab.task, saved: data.saved, today: data.today }} />;
}

const Task = ({ lab }: { lab: Lab }) => lab.task ? <details open className="shrink-0 rounded-xl bg-brand-soft px-4 py-2.5"><summary className="cursor-pointer font-medium text-brand-strong">Task</summary><p className="prose-text mt-1 max-h-32 overflow-y-auto">{lab.task}</p></details> : null;

function StudentLab({ lab, guest, classId, code, peers, opened }: { lab: Lab; guest?: boolean | undefined; classId: string; code: LiveCode | undefined; peers: Peers; opened: boolean }) {
  const [side, setSide] = useState<"teacher" | "mine">("teacher");
  return (
    <div className="flex h-full flex-col gap-3 p-3 sm:p-4">
      <Task lab={lab} />
      <div role="group" aria-label="Show" className="flex shrink-0 rounded-xl bg-line/70 p-1 lg:hidden">{([["teacher", "Teacher’s code"], ["mine", "Your code"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={cx("min-h-10 flex-1 rounded-lg font-medium transition-colors", side === k ? "bg-surface text-ink shadow-sm" : "text-muted")}>{label}</button>)}</div>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className={cx("min-h-0", side !== "teacher" && "max-lg:hidden")}><CodeView title="Teacher’s code" lang={lab.lang} sub={<LiveState code={code} />} code={code} empty="Your teacher hasn’t written anything yet. It shows up here as they type." /></div>
        <div className={cx("min-h-0", side !== "mine" && "max-lg:hidden")}>{opened && <MyEditor lab={lab} classId={classId} pace={peers.ready.includes(lab.by) ? RELAXED_PACE : STUDENT_PACE} push={peers.push} name="Your code" guest={guest} />}</div>
      </div>
      <p className="shrink-0 text-sm text-muted">Your teacher can see your code as you type.{guest && " Copy it before you leave if you want to keep it."}</p>
    </div>
  );
}

const KEEPS = "Whoever has an account keeps what they wrote in their own Labs. Guests can copy theirs before you close it.";
/** The list on the left picks whose code is on screen: the teacher's own editor, one student, or everybody at once. */
function TeacherLab({ lab, meeting, classId, me, roster, by, peers, opened, refresh }: { lab: Lab; meeting: boolean; classId: string; me: string; roster: Student[]; by: Shared["by"]; peers: Peers; opened: boolean; refresh: () => void }) {
  const { hands } = useLiveVideo(), [who, setWho] = useState("me"), now = useNow(2000), student = roster.find((s) => s.id === who), host = lab.by === me, here = roster.filter((s) => s.present);
  const started = roster.filter((s) => by[s.id]).length, item = (on: boolean) => cx("flex min-h-12 w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left transition-colors max-lg:w-auto max-lg:shrink-0", on ? "bg-brand-soft" : "hover:bg-sunken");
  // Absent students come last. Nobody moves while the class is typing, so a name is where it was a moment ago.
  const list = [...roster].sort((a, b) => Number(b.present) - Number(a.present));
  const at = list.findIndex((s) => s.id === who), beside = (step: number) => list[at + step];
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:gap-4">
      <nav aria-label="Whose code to show" className="flex shrink-0 flex-col rounded-2xl border border-line bg-surface lg:w-64">
        <div className="flex items-center gap-3 border-b border-line p-3 max-lg:hidden"><LangMark lang={lab.lang} className="size-10 text-sm" /><div className="min-w-0 leading-tight"><h2 className="truncate text-base!">{langOf(lab.lang)?.name} lab</h2><p className="text-sm text-muted">{started} of {meeting ? plural(roster.length, "person", "people") : plural(roster.length, "student")} started</p></div></div>
        <div className="flex min-h-0 flex-1 gap-1 p-2 max-lg:overflow-x-auto lg:flex-col lg:overflow-y-auto">
          <button type="button" aria-pressed={who === "me"} onClick={() => setWho("me")} className={item(who === "me")}><span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-on-brand"><Code2 className="size-4.5" aria-hidden /></span><span className="min-w-0 leading-tight"><span className="block font-medium">{host ? "Your code" : "Teacher’s code"}</span><span className="block text-sm text-muted max-lg:hidden">{meeting ? "Everybody" : "The whole class"} sees it</span></span></button>
          <button type="button" aria-pressed={who === "all"} onClick={() => setWho("all")} className={item(who === "all")}><span className="grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-muted"><Grid className="size-4.5" aria-hidden /></span><span className="font-medium whitespace-nowrap">{meeting ? "Everybody" : "All students"}</span></button>
          <div aria-hidden className="shrink-0 bg-line max-lg:my-1 max-lg:w-px lg:mx-2 lg:my-1 lg:h-px" />
          {list.map((s) => { const c = by[s.id], typing = c && now - c.at < TYPING_MS; return (
            <button key={s.id} type="button" aria-pressed={who === s.id} onClick={() => setWho(s.id)} className={item(who === s.id)}>
              <Avatar name={s.name} photo={s.photo} className={cx("size-8 text-xs", !s.present && "opacity-50")} />
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-medium max-lg:max-w-32">{s.name}</span><span className={cx("block text-sm whitespace-nowrap", typing ? "text-brand-strong" : "text-muted")}>{typing ? "Typing" : c ? `${plural(countLines(c.files), "line")}, ${ago(c.at, now)}` : s.present ? "Not started" : "Not in class"}</span></span>
              {hands.includes(s.id) ? <span title="Raised a hand" className="text-warn"><Hand className="size-4.5" aria-hidden /><span className="sr-only">Raised a hand</span></span> : typing && <span className="inline-flex text-brand"><LiveDot /></span>}
            </button>
          ); })}
        </div>
        <div className="border-t border-line p-2 max-lg:hidden"><ActionButton variant="secondary" className="w-full" action={async () => { const r = await closeLiveLab({ id: classId }); refresh(); return r; }} confirm={{ title: "Close the lab?", body: meeting ? KEEPS : "Everyone keeps what they wrote in their own Labs, and you can still read students’ code under Live class.", cta: "Close lab" }}>Close lab</ActionButton></div>
      </nav>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        <Task lab={lab} />
        <div className={cx("min-h-0 flex-1", who !== "me" && "hidden")}>{host ? opened && <MyEditor lab={lab} classId={classId} pace={here.length > 0 && here.every((s) => peers.ready.includes(s.id)) ? RELAXED_PACE : TEACHER_PACE} push={peers.push} name="Your code" /> : <CodeView title="Teacher’s code" lang={lab.lang} sub={<LiveState code={by[lab.by]} />} code={by[lab.by]} empty="Nothing written yet." />}</div>
        {student && <div className="min-h-0 flex-1"><CodeView key={student.id} title={student.name} lang={lab.lang} lead={<Avatar name={student.name} photo={student.photo} className="size-9 text-sm" />} sub={<LiveState code={by[student.id]} />} end={<div className="flex"><Step to={beside(-1)} go={setWho} label="Previous student"><ChevronLeft aria-hidden /></Step><Step to={beside(1)} go={setWho} label="Next student"><ChevronRight aria-hidden /></Step></div>} code={by[student.id]} empty={student.present ? `${student.name} hasn’t written anything yet. It shows up here as they type.` : `${student.name} isn’t in class.`} /></div>}
        {who === "all" && <div className="min-h-0 flex-1 overflow-y-auto">{started ? <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">{list.filter((s) => by[s.id]).map((s) => <li key={s.id} className="h-80"><CodeView title={s.name} lang={lab.lang} lead={<Avatar name={s.name} photo={s.photo} className="size-8 text-xs" />} sub={<LiveState code={by[s.id]} />} code={by[s.id]} empty="" onOpen={() => setWho(s.id)} /></li>)}</ul> : <Empty title="No code yet">Each student&rsquo;s code shows up here once they start typing.</Empty>}</div>}
        <div className="lg:hidden"><ActionButton size="sm" variant="secondary" action={async () => { const r = await closeLiveLab({ id: classId }); refresh(); return r; }} confirm={{ title: "Close the lab?", body: meeting ? KEEPS : "Everyone keeps what they wrote in their own Labs.", cta: "Close lab" }}>Close lab</ActionButton></div>
      </div>
    </div>
  );
}

const Step = ({ to, go, label, children }: { to: Student | undefined; go: (id: string) => void; label: string; children: ReactNode }) =>
  <button type="button" disabled={!to} title={to ? `${label}: ${to.name}` : label} onClick={() => to && go(to.id)} className="grid size-10 place-items-center rounded-lg text-muted transition-colors enabled:hover:bg-sunken enabled:hover:text-ink disabled:opacity-35 [&_svg]:size-5">{children}<span className="sr-only">{label}</span></button>;

/** Whether they are typing at this moment, or how long ago they last did. It keeps its own time, so only it redraws. */
function LiveState({ code }: { code: LiveCode | undefined }) {
  const now = useNow(2000);
  if (!code) return null;
  return now - code.at < TYPING_MS ? <span className="inline-flex items-center gap-1.5 text-brand-strong"><LiveDot />Typing</span> : <>{plural(countLines(code.files), "line")}, {ago(code.at, now)}</>;
}

/** The last line that differs, which is where the person is typing. -1 when only the end was removed or nothing changed. */
function changedLine(before: string, after: string) {
  const a = before.split("\n"), b = after.split("\n");
  let i = a.length - 1, j = b.length - 1;
  while (i >= 0 && j >= 0 && a[i] === b[j]) { i--; j--; }
  return j;
}

const COLOR: Record<Kind, string | undefined> = { word: "text-brand-strong", text: "text-[#0b7050] dark:text-[#6ee7b7]", number: "text-warn", note: "text-muted italic", call: "text-[#0369a1] dark:text-[#7dd3fc]", "": undefined };
/** Someone else's code, read-only and up to date. It marks the line being typed and keeps it in view. */
function CodeView({ title, lang, lead, sub, end, code, empty, onOpen }: { title: string; lang: string; lead?: ReactNode; sub?: ReactNode; end?: ReactNode; code: LiveCode | undefined; empty: string; onOpen?: () => void }) {
  const [pick, setPick] = useState(""), files = code?.files ?? [], file = files.find((f) => f.name === pick) ?? files[0], text = file?.content ?? "", name = file?.name ?? "";
  const [seen, setSeen] = useState({ name, text, line: -1 }), box = useRef<HTMLDivElement>(null), lines = useMemo(() => colorLines(text, lang, name), [text, lang, name]);
  if (seen.name !== name || seen.text !== text) setSeen({ name, text, line: seen.name === name && seen.text ? changedLine(seen.text, text) : -1 });
  useEffect(() => {
    const b = box.current, row = seen.line < 0 ? null : b?.querySelector<HTMLElement>(`[data-line="${seen.line}"]`);
    if (!b || !row) return;
    // Only this box scrolls. scrollIntoView would also move the page under whoever is reading it.
    const at = row.offsetTop, low = at + row.offsetHeight;
    if (at < b.scrollTop || low > b.scrollTop + b.clientHeight) b.scrollTop = at - b.clientHeight / 2;
  }, [seen]);
  // A whole class can be typing, so a program that hasn't changed isn't drawn again.
  const rows = useMemo(() => lines.map((l, i) => <div key={i} data-line={i} className={cx("flex whitespace-pre transition-colors duration-500", i === seen.line && "bg-brand-soft")}><span aria-hidden className="w-12 shrink-0 pr-4 text-right text-muted select-none">{i + 1}</span><span className="pr-4">{l.length ? l.map(([kind, t], j) => <span key={j} className={COLOR[kind]}>{t}</span>) : " "}</span></div>), [lines, seen.line]);
  return (
    <section aria-label={title} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex min-h-14 items-center gap-3 border-b border-line px-4 py-2">
        {lead}<div className="min-w-0 flex-1 leading-tight"><h2 className="truncate text-base!">{title}</h2>{code && sub && <p className="text-sm text-muted">{sub}</p>}</div>
        {code && (onOpen ? <Button size="sm" variant="quiet" onClick={onOpen}>Open</Button> : <CopyButton text={text} label="Copy code" />)}{end}
      </div>
      {files.length > 1 && <div role="group" aria-label="File" className="flex gap-1 overflow-x-auto border-b border-line px-3 py-1.5">{files.map((f) => <button key={f.name} type="button" aria-pressed={f === file} onClick={() => setPick(f.name)} className={cx("min-h-8 rounded-md px-2.5 font-mono text-sm whitespace-nowrap", f === file ? "bg-sunken text-ink" : "text-muted hover:text-ink")}>{f.name}</button>)}</div>}
      {code ? <div ref={box} tabIndex={0} role="group" aria-label={`${title}, code`} className={cx("relative min-h-0 flex-1 overflow-auto py-3 font-mono leading-relaxed [tab-size:4]", onOpen ? "text-sm" : "text-[0.9375rem]")}>
        <div className="w-max min-w-full">{rows}</div>
      </div> : <p className="grid flex-1 place-content-center p-6 text-center text-muted">{empty}</p>}
      {code?.out && <div className={cx("shrink-0 overflow-auto border-t border-line bg-sunken px-4", onOpen ? "max-h-20 py-2" : "max-h-[35%] py-3")}><h3 className="mb-1 text-sm font-medium text-muted">Last run printed</h3><pre className="font-mono text-sm whitespace-pre-wrap">{code.out}</pre></div>}
    </section>
  );
}
