"use client";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "sonner";
import { dayKey, fmtDay, plural } from "@/lib/format";
import { WATCHED } from "@/lib/recording";
import { copyLecturePlaylist, deleteLecture, saveLecture } from "@/server/actions/classes";
import type { LectureView, SyllabusSection } from "@/server/lectures";
import { ActionButton, Modal, useAction } from "./client";
import { BookOpen, Check, ChevronLeft, ChevronRight, ClipboardList, Copied, Copy, ExternalLink, Play, Plus, Trash2 } from "./icons";
import Link from "./link";
import { Player } from "./recording";
import { Badge, Button, buttonClass, cx, Field, Meter, Panel } from "./ui";

const monthOf = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const seen = (l: LectureView) => l.recording !== null && l.recording.percent >= WATCHED;
/** The parts of the syllabus these topics belong to, in one line. */
const partsOf = (sections: SyllabusSection[], topics: string[]) => sections.filter((s) => s.topics.some((t) => topics.includes(t))).map((s) => s.title).join(", ").slice(0, 300);

/** Ticks the topics a lecture covered. Each part folds, so a long syllabus stays short. */
function Topics({ sections, chosen, onChange }: { sections: SyllabusSection[]; chosen: string[]; onChange: (next: string[]) => void }) {
  if (!sections.length) return null;
  const flip = (t: string) => onChange(chosen.includes(t) ? chosen.filter((x) => x !== t) : [...chosen, t]);
  return (
    <fieldset><legend className="mb-1.5 font-medium">Topics covered (optional)</legend>
      <div className="app max-h-64 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-surface!">{sections.map((s) => { const n = s.topics.filter((t) => chosen.includes(t)).length; return (
        <details key={s.title} open={n > 0}><summary className="flex min-h-12 items-center gap-3 px-4 py-2"><span className="min-w-0 flex-1 font-medium">{s.title}</span>{n > 0 && <span className="num text-sm text-brand-strong">{n} of {s.topics.length}</span>}</summary>
          <div className="px-4 pb-3">{s.topics.map((t) => <label key={t} className="flex min-h-10 items-start gap-3 py-1.5"><input type="checkbox" className="mt-1 size-4.5 shrink-0 accent-brand" checked={chosen.includes(t)} onChange={() => flip(t)} /><span>{t}</span></label>)}</div></details>); })}</div>
    </fieldset>
  );
}

interface FormProps { classes: { id: string; name: string }[]; sections: Record<string, SyllabusSection[]>; first?: string; lecture?: LectureView; trigger: ReactNode }
/** Adds a lecture, or changes one. */
export function LectureForm({ classes, sections, first, lecture: l, trigger }: FormProps) {
  const { pending, run } = useAction(), router = useRouter(), [classId, setClassId] = useState(l?.classId ?? first ?? classes[0]?.id ?? ""), [topics, setTopics] = useState(l?.tags ?? []), here = sections[classId] ?? [];
  if (!classes.length) return null;
  return (
    <Modal title={l ? "Edit lecture" : "Add a lecture"} trigger={trigger}>{(close) => (
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault(); const f = new FormData(e.currentTarget), read = (k: string) => String(f.get(k) ?? "");
        run(() => saveLecture({ id: classId, ...(l && { lectureId: l.id }), date: read("date"), title: read("title"), youtubeUrl: read("youtubeUrl"), notesUrl: read("notesUrl"), description: read("description"), moduleTitle: here.length ? partsOf(here, topics) : (l?.moduleTitle ?? ""), tags: topics }), () => { if (!l) setTopics([]); close(); router.refresh(); });
      }}>
        <Field label="Title"><input className="field" name="title" required maxLength={200} defaultValue={l?.title} placeholder="Joins and subqueries" /></Field>
        <Field label="YouTube link" hint="Set the video to “Unlisted” on YouTube, so only people with the link can find it."><input className="field" type="url" name="youtubeUrl" required={!l || Boolean(l.video || l.link)} maxLength={1000} defaultValue={l ? l.link || (l.video && `https://youtu.be/${l.video}`) : ""} placeholder="https://youtu.be/..." /></Field>
        <div className={cx("grid gap-4", !l && classes.length > 1 && "sm:grid-cols-2")}>
          {!l && classes.length > 1 && <Field label="Class"><select className="field" value={classId} onChange={(e) => { setClassId(e.target.value); setTopics([]); }}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>}
          <Field label="Date of the class"><input className="field" type="date" name="date" required defaultValue={dayKey(l ? new Date(l.at) : new Date())} /></Field>
        </div>
        <Topics sections={here} chosen={topics} onChange={setTopics} />
        <Field label="Notes link (optional)"><input className="field" type="url" name="notesUrl" maxLength={1000} defaultValue={l?.notes} placeholder="https://..." /></Field>
        <Field label="What it was about (optional)"><textarea className="field" name="description" rows={2} maxLength={4000} defaultValue={l?.about} /></Field>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving" : l ? "Save" : "Add lecture"}</Button></div>
      </form>)}</Modal>
  );
}
export const AddLecture = (p: Omit<FormProps, "trigger" | "lecture">) => <LectureForm {...p} trigger={<Button><Plus aria-hidden />Add lecture</Button>} />;

const PLAYLIST_KEY = "citadel:copied-lecture-playlist";
const PLAYLIST_EVENT = "citadel:playlist-clipboard";

interface CopiedPlaylist {
  sourceClassId: string;
  sourceClassName: string;
  count: number;
  copiedAt: number;
}

let cachedRaw: string | null | undefined;
let cachedVal: CopiedPlaylist | null = null;

function readCopiedPlaylist(): CopiedPlaylist | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PLAYLIST_KEY);
    if (raw === cachedRaw) return cachedVal;
    cachedRaw = raw;
    if (!raw) {
      cachedVal = null;
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<CopiedPlaylist>;
    if (!parsed.sourceClassId || !parsed.sourceClassName || !parsed.count) {
      cachedVal = null;
      return null;
    }
    cachedVal = {
      sourceClassId: String(parsed.sourceClassId),
      sourceClassName: String(parsed.sourceClassName),
      count: Number(parsed.count),
      copiedAt: Number(parsed.copiedAt || 0),
    };
    return cachedVal;
  } catch {
    cachedVal = null;
    return null;
  }
}

function writeCopiedPlaylist(next: CopiedPlaylist | null) {
  if (typeof window === "undefined") return;
  try {
    if (next) window.localStorage.setItem(PLAYLIST_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(PLAYLIST_KEY);
    cachedRaw = undefined;
    window.dispatchEvent(new Event(PLAYLIST_EVENT));
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

function subscribePlaylist(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === PLAYLIST_KEY || e.key === null) cb();
  };
  window.addEventListener(PLAYLIST_EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PLAYLIST_EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Lets teachers/Architect copy an entire classroom's lecture playlist and paste it into any other classroom they teach. */
export function PlaylistCopyPaste({
  classId,
  className,
  lectureCount,
  otherClasses,
}: {
  classId: string;
  className: string;
  lectureCount: number;
  otherClasses: { id: string; name: string }[];
}) {
  const router = useRouter();
  const { pending, run } = useAction();
  const copied = useSyncExternalStore(subscribePlaylist, readCopiedPlaylist, () => null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [targetId, setTargetId] = useState(otherClasses[0]?.id ?? "");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [preserveDates, setPreserveDates] = useState(true);

  const canPasteHere = Boolean(copied && copied.sourceClassId !== classId);
  const isCopiedFromHere = Boolean(copied && copied.sourceClassId === classId);

  const handleCopyToClipboard = () => {
    writeCopiedPlaylist({
      sourceClassId: classId,
      sourceClassName: className,
      count: lectureCount,
      copiedAt: Date.now(),
    });
    toast.success(
      `Copied ${plural(lectureCount, "lecture")} from ${className}. Open another classroom's Lectures tab and click Paste playlist.`,
    );
    setCopyOpen(false);
  };

  const handleDirectCopy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetId) return;
    run(
      () =>
        copyLecturePlaylist({
          sourceClassId: classId,
          targetClassId: targetId,
          skipDuplicates,
          preserveDates,
        }),
      () => {
        setCopyOpen(false);
        router.refresh();
      },
    );
  };

  const handlePaste = (e: React.FormEvent) => {
    e.preventDefault();
    if (!copied) return;
    run(
      () =>
        copyLecturePlaylist({
          sourceClassId: copied.sourceClassId,
          targetClassId: classId,
          skipDuplicates,
          preserveDates,
        }),
      () => {
        setPasteOpen(false);
        router.refresh();
      },
    );
  };

  return (
    <>
      {canPasteHere && copied && (
        <Modal
          title="Paste lecture playlist"
          open={pasteOpen}
          onOpenChange={setPasteOpen}
          trigger={
            <Button variant="secondary" className="border-brand/50! bg-brand-soft/60! text-brand-strong! hover:bg-brand-soft!">
              <ClipboardList aria-hidden />
              Paste playlist ({copied.count})
            </Button>
          }
        >
          <form className="space-y-4" onSubmit={handlePaste}>
            <div className="rounded-xl border border-line bg-sunken/70 p-3.5 text-sm">
              <p className="font-medium text-ink">
                Copy {plural(copied.count, "lecture")} from <strong className="text-brand-strong">{copied.sourceClassName}</strong>
              </p>
              <p className="mt-1 text-muted">
                Destination: <strong className="text-ink">{className}</strong>. All titles, YouTube videos, notes links, descriptions, and syllabus tags are copied cleanly.
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="mt-0.5 size-4.5 shrink-0 accent-brand"
                />
                <span>
                  <span className="block font-medium text-ink">Skip duplicates already in this classroom</span>
                  <span className="block text-xs text-muted">Matches by YouTube video ID or link so re-pasting only adds new lectures.</span>
                </span>
              </label>

              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={preserveDates}
                  onChange={(e) => setPreserveDates(e.target.checked)}
                  className="mt-0.5 size-4.5 shrink-0 accent-brand"
                />
                <span>
                  <span className="block font-medium text-ink">Keep original lecture dates</span>
                  <span className="block text-xs text-muted">Uncheck to stamp all pasted lectures with today&rsquo;s date instead.</span>
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              <Button
                variant="quiet"
                size="sm"
                disabled={pending}
                onClick={() => {
                  writeCopiedPlaylist(null);
                  setPasteOpen(false);
                }}
              >
                Clear copied
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={pending} onClick={() => setPasteOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "Pasting..." : `Paste ${plural(copied.count, "lecture")}`}
                </Button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {lectureCount > 0 && (
        <Modal
          title="Copy lecture playlist"
          open={copyOpen}
          onOpenChange={setCopyOpen}
          trigger={
            <Button variant="secondary">
              {isCopiedFromHere ? <Copied aria-hidden className="text-brand-strong" /> : <Copy aria-hidden />}
              {isCopiedFromHere ? "Playlist copied" : "Copy playlist"}
            </Button>
          }
        >
          <div className="space-y-5">
            {/* Option 1: Copy to clipboard to paste in any classroom */}
            <div className="rounded-xl border border-brand-pale/80 bg-brand-soft/50 p-4">
              <p className="text-sm font-semibold text-ink">
                Copy whole playlist ({plural(lectureCount, "lecture")})
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Copies every lecture and recorded video from <strong>{className}</strong>. Then open any other classroom&rsquo;s Lectures tab and click <strong>Paste playlist</strong>.
              </p>
              <Button size="sm" className="mt-3" onClick={handleCopyToClipboard}>
                <Copy aria-hidden />
                {isCopiedFromHere ? "Copy again" : "Copy playlist to paste later"}
              </Button>
            </div>

            {/* Option 2: Direct 1-step copy into another classroom */}
            {otherClasses.length > 0 && (
              <form className="space-y-4 border-t border-line pt-4" onSubmit={handleDirectCopy}>
                <div>
                  <p className="text-sm font-semibold text-ink">Or paste directly into a classroom now</p>
                  <p className="mt-0.5 text-xs text-muted">
                    Send all {plural(lectureCount, "lecture")} straight to another class you teach.
                  </p>
                </div>

                <Field label="Target classroom">
                  <select
                    className="field"
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    required
                  >
                    {otherClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="space-y-2 text-sm">
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="size-4.5 shrink-0 accent-brand"
                    />
                    <span>Skip duplicates already in target classroom</span>
                  </label>
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={preserveDates}
                      onChange={(e) => setPreserveDates(e.target.checked)}
                      className="size-4.5 shrink-0 accent-brand"
                    />
                    <span>Keep original lecture dates</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="secondary" disabled={pending} onClick={() => setCopyOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={pending || !targetId}>
                    {pending ? "Copying..." : "Copy into classroom"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

function Screen({ l, student }: { l: LectureView; student: boolean }) {
  if (l.video && l.recording) return <div className="bg-black"><Player classId={l.classId} recording={l.recording} title={`${l.title}, ${l.recording.name}`} track={student} /></div>;
  if (l.video) return <iframe className="block aspect-video w-full bg-black" src={`https://www.youtube-nocookie.com/embed/${l.video}?rel=0&playsinline=1`} title={l.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />;
  if (!l.link) return null; // A day with only notes has no screen.
  return <div className="grid aspect-video place-items-center bg-sunken p-6 text-center"><div><p className="text-muted">This video opens on its own site.</p><a href={l.link} target="_blank" rel="noreferrer" className={buttonClass("primary", "md", "mt-4")}>Open the video<ExternalLink aria-hidden /></a></div></div>;
}

/** The video on one side, every other lecture on the other. */
export function Lectures({ list, student, sections = {}, oneClass }: { list: LectureView[]; student: boolean; sections?: Record<string, SyllabusSection[]>; /** Inside a class its name doesn't need saying again. */ oneClass: boolean }) {
  const [query, setQuery] = useState(""), [oldest, setOldest] = useState(false), [picked, setPicked] = useState("");
  // `list` comes newest first. Before and after always follow the calendar, however the list is sorted.
  const l = list.find((x) => x.id === picked) ?? list[0], at = l ? list.indexOf(l) : -1, before = list[at + 1], after = at > 0 ? list[at - 1] : undefined;
  if (!l) return null;
  const q = query.trim().toLowerCase(), found = q ? list.filter((x) => [x.title, x.className, x.moduleTitle, fmtDay(x.at), ...x.tags].some((t) => t.toLowerCase().includes(q))) : list, months = [...Map.groupBy(oldest ? [...found].reverse() : found, (x) => monthOf(x.at))];
  const r = l.recording, open = (id: string) => { setPicked(id); const top = document.getElementById("lecture"); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth" }); };
  return (
    <div id="lecture" className="grid scroll-mt-20 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Panel className="overflow-hidden">
        <Screen key={l.id} l={l} student={student} />
        <div className="p-5 sm:p-7">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-muted">{fmtDay(l.at)}{!oneClass && <span>{l.className}</span>}{student && seen(l) ? <Badge tone="brand">Watched</Badge> : student && l.missed && <Badge tone="warn">You missed this class</Badge>}</p>
          <h2 className="mt-1 text-2xl">{l.title}</h2>
          {r && (student ? r.percent > 0 && !seen(l) && <div className="mt-3 max-w-xs"><Meter value={r.percent} label={`${r.percent}% watched`} /><p className="num mt-1.5 text-sm text-muted">{r.percent}% watched</p></div> : <p className="num mt-1.5 text-muted">{r.watched} of {plural(l.size, "student")} watched it{r.opened > r.watched && `, ${r.opened - r.watched} more started`}</p>)}
          {l.about && <p className="prose-text mt-3">{l.about}</p>}
          {l.tags.length > 0 && <><h3 className="mt-6 text-base">What it covers</h3><ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">{l.tags.map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-1 size-4 shrink-0 text-brand" aria-hidden /><span className="min-w-0">{t}</span></li>)}</ul></>}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {l.notes && <a href={l.notes} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm")}>Notes<ExternalLink aria-hidden /></a>}
            <Link href={`/classes/${l.classId}/syllabus`} className={buttonClass("quiet", "sm")}>Syllabus</Link>
            {l.editable && <><LectureForm key={`${l.id}${l.title}${l.tags.length}`} lecture={l} classes={[{ id: l.classId, name: l.className }]} sections={sections} trigger={<Button size="sm" variant="quiet">Edit</Button>} /><ActionButton size="sm" variant="quiet" action={() => deleteLecture({ id: l.classId, lectureId: l.id })} confirm={{ title: `Delete “${l.title}”?`, body: "Students won't see it any more. The video stays on YouTube.", cta: "Delete" }}><Trash2 aria-hidden />Delete</ActionButton></>}
          </div>
        </div>
        {(before || after) && <nav aria-label="Other days" className="grid grid-cols-2 border-t border-line">{([[before, "Earlier"], [after, "Later"]] as const).map(([x, word], i) => x ? <button key={word} type="button" onClick={() => open(x.id)} className={cx("group flex min-h-16 min-w-0 items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-sunken sm:px-7", i && "flex-row-reverse border-l border-line text-right!")}>{i ? <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden /> : <ChevronLeft className="size-5 shrink-0 text-muted" aria-hidden />}<span className="min-w-0"><span className="block text-sm text-muted">{word}</span><span className="block truncate font-medium">{x.title}</span></span></button> : <span key={word} />)}</nav>}
      </Panel>

      <Panel aria-label="All lectures" className="overflow-hidden lg:sticky lg:top-6">
        <div className="border-b border-line p-4"><div className="flex items-center justify-between gap-3"><h2 className="text-lg">{plural(list.length, "lecture")}</h2>{list.length > 1 && <Button size="sm" variant="quiet" onClick={() => setOldest(!oldest)}>{oldest ? "Oldest first" : "Newest first"}</Button>}</div>
          {list.length > 6 && <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a topic or a date" aria-label="Find a lecture" className="field mt-2" />}</div>
        <div className="overflow-y-auto lg:max-h-[calc(100dvh-13rem)]">{months.length ? months.map(([month, rows]) => (
          <section key={month}><h3 className="px-4 pt-4 pb-1.5 text-sm font-medium text-muted">{month}</h3><ul>{rows.map((x) => { const on = x.id === l.id; return (
            <li key={x.id}><button type="button" onClick={() => open(x.id)} aria-current={on ? "true" : undefined} className={cx("flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors", on ? "bg-brand-soft" : "hover:bg-sunken")}>
              <span className={cx("grid size-8 shrink-0 place-items-center rounded-full", on ? "bg-brand text-on-brand" : seen(x) ? "bg-brand-soft text-brand-strong" : "bg-sunken text-muted")}>{seen(x) && !on ? <Check className="size-4" aria-label="Watched" /> : x.video || x.link ? <Play filled className="size-3.5" aria-hidden /> : <BookOpen className="size-4" aria-hidden />}</span>
              <span className="min-w-0 flex-1"><span className={cx("block leading-snug font-medium break-words", on && "text-brand-strong")}>{x.title}</span><span className="block text-sm text-muted">{fmtDay(x.at)}{!oneClass && `, ${x.className}`}{student && x.missed && !seen(x) && <span className="text-warn">, missed</span>}</span></span>
            </button></li>); })}</ul></section>
        )) : <p className="p-5 text-muted">Nothing matches “{query}”.</p>}<div className="h-2" /></div>
      </Panel>
    </div>
  );
}
