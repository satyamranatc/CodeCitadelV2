"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { fmtTimeShort, plural } from "@/lib/format";
import { countWords, notebookHtmlToText, topicProgress, type NotebookAiReview, type NotebookConfig, type NotebookTheme } from "@/lib/notebook-templates";
import { evaluateStudentNotebook, keepNotebook, saveWork, unsubmitWork } from "@/server/actions/classes";
import { LinkFields, useAction } from "./client";
import { Check, Maximize, X } from "./icons";
import { NotebookPreview, PageEditor, PaperPicker } from "./notebook-paper";
import { Button, cx, Meter, Ring } from "./ui";

type Links = { label: string; url: string }[];
interface Kept { html: string; paper: NotebookTheme; links: Links; at: number }
const readKept = (key: string): Kept | null => { try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; } };

export function StudentNotebook({ classId, workId, me, title, config, status, initialHtml, initialLinks, initialPaper, savedAt, locked }: {
  classId: string; workId: string; /** So the next student on a shared computer never sees these notes. */ me: string; title: string; config: NotebookConfig; status: string; initialHtml: string; initialLinks: Links; initialPaper?: NotebookTheme | ""; savedAt: number; locked: boolean;
}) {
  const { pending, run } = useAction(), router = useRouter();
  const page = useRef<HTMLDivElement>(null), slot = `notebook:${workId}:${me}`;
  const [html, setHtml] = useState(initialHtml), [links, setLinks] = useState(initialLinks), [paper, setPaper] = useState<NotebookTheme>(initialPaper || config.theme || "cream");
  const [note, setNote] = useState(savedAt ? "Saved" : "Saves by itself"), [big, setBig] = useState(false), [showLinks, setShowLinks] = useState(initialLinks.length > 0);
  const writing = status !== "turned_in" && !locked, changed = useRef(false), closed = useRef(false);

  // Notes from this device win when they are newer: the page was closed, or the internet went, before they were sent.
  useEffect(() => {
    if (!writing) return;
    const kept = readKept(slot);
    if (!kept || kept.at <= savedAt || kept.html === initialHtml || !page.current) return;
    page.current.innerHTML = kept.html;
    page.current.dispatchEvent(new InputEvent("input", { bubbles: true }));
    setPaper(kept.paper); setLinks(kept.links); setNote("Brought back from this device");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Once, when the notebook opens.
  }, []);
  // Kept on the device at once, and sent after a short pause. Marked work stays as the teacher saw it until it is turned in again.
  useEffect(() => {
    if (!writing || !changed.current) return;
    try { localStorage.setItem(slot, JSON.stringify({ html, paper, links, at: Date.now() } satisfies Kept)); } catch { /* A full or closed store. The server still has it. */ }
    if (status !== "draft") return;
    const send = async () => {
      if (closed.current || !changed.current) return;
      changed.current = false;
      const r = await keepNotebook({ id: classId, classworkId: workId, notebookHtml: html, paper, links: links.filter((l) => URL.canParse(l.url)) }).catch(() => null);
      if (!r?.ok) changed.current = true;
      if (!closed.current) setNote(r?.ok ? `Saved at ${fmtTimeShort(new Date())}` : "Kept on this device. It is sent when you write again.");
    };
    const wait = setTimeout(send, 3000), leaving = () => { if (document.visibilityState === "hidden") void send(); };
    document.addEventListener("visibilitychange", leaving);
    return () => { clearTimeout(wait); document.removeEventListener("visibilitychange", leaving); };
  }, [html, paper, links, writing, status, slot, classId, workId]);
  useEffect(() => {
    if (!big) return;
    const out = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(false); };
    document.body.style.overflow = "hidden"; addEventListener("keydown", out);
    return () => { document.body.style.overflow = ""; removeEventListener("keydown", out); };
  }, [big]);

  const touch = <T,>(put: (x: T) => void) => (x: T) => { changed.current = true; if (status === "draft") setNote("Saving"); else setNote("Kept on this device until you turn it in"); put(x); };
  const change = touch(setHtml), words = countWords(notebookHtmlToText(html)), parts = topicProgress(html, config.topics), left = parts.filter((p) => !p.done);

  /** Goes to a topic's heading, and writes the heading first if it isn't there. */
  const open = (name: string) => {
    const el = page.current;
    if (!el) return;
    const flat = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    let head = [...el.querySelectorAll("h2")].find((h) => flat(h.textContent ?? "").replace(/^\d+ /, "") === flat(name)), last: Element;
    if (head) { last = head; while (last.nextElementSibling && last.nextElementSibling.tagName !== "H2") last = last.nextElementSibling; }
    if (!head || last! === head) {
      const line = document.createElement("p"); line.append(document.createElement("br"));
      if (!head) { if (!notebookHtmlToText(el.innerHTML)) el.innerHTML = ""; head = document.createElement("h2"); head.textContent = name; el.append(head); }
      head.after(line); last = line;
      el.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
    if (!last!.hasChildNodes()) last!.append(document.createElement("br"));
    el.focus({ preventScroll: true });
    const range = document.createRange(); range.selectNodeContents(last!); range.collapse(false);
    getSelection()?.removeAllRanges(); getSelection()?.addRange(range);
    head.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const turnIn = () => {
    closed.current = true;
    run(async () => {
      const r = await saveWork({ id: classId, classworkId: workId, text: "", notebookHtml: html, paper, links: links.filter((l) => l.url.trim()), turnIn: true });
      if (r.ok) { try { localStorage.removeItem(slot); } catch { /* Nothing was kept. */ } } else closed.current = false;
      return r;
    }, () => { setBig(false); router.refresh(); });
  };

  if (!writing) return (
    <div className="space-y-4">
      {(status !== "draft" || initialHtml) && <NotebookPreview html={initialHtml} theme={paper} title={title} />}
      {initialLinks.length > 0 && <ul>{initialLinks.map((l) => <li key={l.url}><a className="inline-flex min-h-11 items-center font-medium break-all text-brand-strong underline underline-offset-4" href={l.url} target="_blank" rel="noreferrer">{l.label || l.url}</a></li>)}</ul>}
      {status === "turned_in" ? <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-muted">Your teacher has it now. You can take it back until it is marked.</p><Button variant="secondary" disabled={pending} onClick={() => run(() => unsubmitWork({ id: classId, classworkId: workId }), () => router.refresh())}>Take it back to edit</Button></div>
        : <p className="text-muted">The due date has passed, and late work isn&rsquo;t accepted.</p>}
    </div>
  );

  const button = <Button disabled={pending || !words} onClick={turnIn}>{status === "returned" ? "Turn in again" : "Turn in"}</Button>;
  return (
    <div className={cx(big ? "fixed inset-0 z-50 flex flex-col gap-3 overflow-y-auto bg-bg p-3 sm:p-5 lg:overflow-hidden" : "space-y-5")}>
      <div className={cx("grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]", big ? "min-h-0 flex-1 max-lg:flex max-lg:flex-col-reverse" : "items-start max-lg:flex max-lg:flex-col-reverse max-lg:items-stretch")}>
        <div className={cx("min-w-0", big && "flex min-h-0 flex-1 flex-col")}>
          <PageEditor page={page} html={initialHtml} onChange={change} theme={paper} ownWords tall={big} label={`Your notebook for ${title}`} placeholder={config.topics.length ? "Choose a topic to begin, or just start writing" : "Start writing"}
            top={<button type="button" onClick={() => setBig(!big)} aria-label={big ? "Leave full screen" : "Write in full screen"} title={big ? "Leave full screen" : "Write in full screen"} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink sm:size-10">{big ? <X className="size-5" /> : <Maximize className="size-5" />}</button>} />
        </div>
        <aside className={cx("min-w-0 space-y-6", big ? "lg:overflow-y-auto" : "lg:sticky lg:top-6")}>
          {parts.length > 0 && <section aria-label="Topics"><div className="mb-3 flex items-center gap-3"><Ring value={((parts.length - left.length) / parts.length) * 100} className="size-14"><span className="text-sm font-semibold">{parts.length - left.length}/{parts.length}</span></Ring><div><h4 className="font-semibold">Topics</h4><p className="text-sm text-muted">{left.length ? "Choose one to write about it" : "Every topic has something"}</p></div></div>
            <ul className="flex gap-2 max-lg:-mx-1 max-lg:overflow-x-auto max-lg:px-1 max-lg:pb-1 lg:flex-col lg:gap-0.5">{parts.map((p, i) => <li key={i} className="shrink-0 max-lg:max-w-56"><button type="button" title={p.hint || undefined} onClick={() => open(p.name)} className="flex min-h-11 w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-sunken max-lg:border max-lg:border-line">
              <span className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", p.done ? "text-brand" : "border border-line-strong")}>{p.done && <Check filled className="size-5" />}</span><span className="min-w-0"><span className="block font-medium max-lg:truncate">{p.name}</span><span className="block text-sm text-muted max-lg:truncate">{p.words ? plural(p.words, "word") : p.hint || "Not started"}</span></span></button></li>)}</ul></section>}
          <section aria-label="Paper" className={cx(big && "max-lg:hidden")}><h4 className="mb-2 font-semibold">Paper</h4><PaperPicker value={paper} onChange={touch(setPaper)} /></section>
        </aside>
      </div>
      {!big && (showLinks ? <LinkFields value={links} onChange={touch(setLinks)} /> : <Button variant="quiet" size="sm" className="-ml-3" onClick={() => { setShowLinks(true); setLinks([{ label: "", url: "" }]); }}>Add a link</Button>)}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 text-sm text-muted"><span className="num">{plural(words, "word")}</span>. <span role="status">{note}</span>.{words > 0 && left.length > 0 && <span className="block">Still short: {left.slice(0, 3).map((p) => p.name).join(", ")}{left.length > 3 && ` and ${left.length - 3} more`}.</span>}</p>{button}
      </div>
    </div>
  );
}

/** What the AI thought of a notebook. A first look for the student, and a starting point for the teacher's marks. */
export function NotebookAiReport({ review, classId, workId, studentId, canRefresh, waiting }: { review: NotebookAiReview | null | undefined; classId: string; workId: string; studentId?: string; canRefresh?: boolean; waiting?: boolean }) {
  const { pending, run } = useAction(), router = useRouter(), [tries, setTries] = useState(0), looking = !review && Boolean(waiting) && tries < 6;
  useEffect(() => {
    if (!looking) return;
    const t = setTimeout(() => { setTries((n) => n + 1); router.refresh(); }, 6000);
    return () => clearTimeout(t);
  }, [looking, tries, router]);
  const ask = studentId && canRefresh ? <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => evaluateStudentNotebook({ id: classId, classworkId: workId, studentId }), () => router.refresh())}>{pending ? "Reading it" : review ? "Look again" : "Get a first look"}</Button> : null;
  if (!review) return ask ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sunken p-4"><p className="min-w-0 flex-1 basis-56 text-muted">AI can read this and suggest marks and feedback. You decide what to give.</p>{ask}</div>
    : waiting ? <p role="status" className="rounded-2xl bg-sunken p-4 text-muted">{looking ? "AI is reading your notebook. The first look shows up here in a moment." : "The first look is taking longer than usual. Your notebook is safe with your teacher."}</p> : null;

  const list = (title: string, items: string[]) => items.length > 0 && <div><h5 className="mb-2 font-semibold">{title}</h5><ul className="list-disc space-y-1.5 pl-5 marker:text-brand">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></div>;
  return (
    <section aria-label="First look by AI" className="rounded-2xl border border-line p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-5"><Ring value={review.maxMarks ? (review.marks / review.maxMarks) * 100 : 0} className="size-24"><strong className="block text-xl font-semibold">{review.marks}</strong><span className="text-sm text-muted">of {review.maxMarks}</span></Ring>
        <div className="min-w-0 flex-1 basis-60"><h4 className="text-lg font-semibold">First look by AI</h4><p className="mt-1">{review.summary}</p><p className="mt-1 text-sm text-muted">{studentId ? "Only a suggestion. The marks you give are the ones that count." : "Your teacher gives the final marks."}</p></div>{ask}</div>
      {review.criteriaScores.length > 0 && <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">{review.criteriaScores.map((c, i) => <li key={i}><p className="mb-1.5 flex justify-between gap-3"><span className="font-medium">{c.name}</span><span className="num shrink-0 text-muted">{c.score} of {c.max}</span></p><Meter value={c.max ? (c.score / c.max) * 100 : 0} label={`${c.score} of ${c.max}`} />{c.note && <p className="mt-1.5 text-sm text-muted">{c.note}</p>}</li>)}</ul>}
      {(review.strengths.length > 0 || review.improvements.length > 0) && <div className="mt-6 grid grid-cols-1 gap-6 border-t border-line pt-5 sm:grid-cols-2">{list("What went well", review.strengths)}{list("What to add next", review.improvements)}</div>}
    </section>
  );
}
