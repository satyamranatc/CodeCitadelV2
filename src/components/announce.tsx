"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { BLANK, FARTHEST, POST_TYPES, type PostType, type Template, TEMPLATES, templateText } from "@/lib/announcement";
import { clock, dayNames, grouped, type Slot, slotsOn } from "@/lib/attendance";
import { dayKey, plural, toLocalInput, youtubeId } from "@/lib/format";
import { newKey } from "@/lib/new-key";
import { addName, callsAethria, namedIn, type Mention } from "@/lib/mentions";
import { extOf, FILE_MAX, FILE_MB, fileUrl, fmtSize, isDoc, isPdf, isPhoto, linksIn, MOST_FILES, MOST_LINKS, onlyLink, plainName } from "@/lib/post-files";
import { shrink } from "@/lib/shrink";
import { postAnnouncement } from "@/server/actions/classes";
import { asked } from "./aethria-call";
import { useAction } from "./client";
import { CalendarClock, ChevronRight, ImagePlus, Layers, Link2, RefreshCw, Upload, X } from "./icons";
import { MentionBox } from "./mention-box";
import { DocMark, PdfMark, PostLinks } from "./post-files";
import { Avatar, Button, cx, Panel } from "./ui";

/** One file being shared. It starts travelling the moment it is dropped, so Post is quick. */
interface Item { key: string; name: string; title: string; kind: "photo" | "pdf" | "doc"; bytes: number; show?: string; state: "sending" | "ready" | "failed"; id?: string; file: File }
interface Named { key: string; url: string; label: string }
const listed = (l: string[]) => l.join(", ").replace(/, ([^,]*)$/, " and $1");
const ACCEPT = "image/*,application/pdf,.pdf,.docx,.pptx,.xlsx,.txt,.md,.csv,.ipynb,.py,.java,.js,.sql,.c,.cpp";
const kindOf = (f: File): Item["kind"] | null => (isPdf(f) ? "pdf" : isPhoto(f) ? "photo" : isDoc(f) ? "doc" : null);
/** Tomorrow at eight in the morning, when most of these are meant to arrive. */
const tomorrow = () => `${dayKey(Date.now() + 86_400_000)}T08:00`;
/** The first and the last moment that can be chosen, and the day an announcement is about: the one it goes out on. */
const soonest = () => toLocalInput(new Date()), farthest = () => `${dayKey(Date.now() + (FARTHEST - 1) * 86_400_000)}T23:59`, dayOf = (at: string) => at.slice(0, 10) || dayKey(new Date());
const chip = "flex min-h-10 cursor-pointer items-center rounded-full border border-line px-3.5 text-sm font-medium text-muted transition-colors hover:text-ink has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand pointer-coarse:min-h-11";
/** A photo is made small enough for a phone but large enough to read a whiteboard. */
async function send(classId: string, file: File, kind: Item["kind"]) {
  const form = new FormData();
  if (kind !== "photo") form.set("file", file, file.name);
  else {
    const p = await shrink(file, 2000, 700_000).catch(() => { throw new Error("That photo couldn’t be opened. Try a JPEG or PNG."); });
    form.set("file", new Blob([Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0))], { type: "image/jpeg" }), file.name || "Photo"); form.set("width", String(p.width)); form.set("height", String(p.height));
  }
  const r = await fetch(fileUrl(classId, "").slice(0, -1), { method: "POST", body: form }), body = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!r.ok || !body.id) throw new Error(body.message ?? "That file didn’t arrive. Check your connection and try again.");
  return body.id;
}

/** Another class of the same teacher. */
export interface OtherClass { id: string; name: string; section: string; students: number; slots: Slot[] }
/** A checkbox for every class of the teacher, so one announcement reaches several. The class that is open always gets it. */
function ClassPicker({ here, others, chosen, disabled, onChoose }: { here: string; others: OtherClass[]; chosen: string[]; disabled: boolean; onChoose: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), list = useId(), every = chosen.length === others.length;
  useEffect(() => {
    if (!open) return;
    document.getElementById(list)?.scrollIntoView({ block: "nearest" });
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("focusin", away);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); };
  }, [open, list]);
  const row = "flex min-h-12 items-center gap-3 rounded-xl px-3 py-2", tick = "size-4.5 shrink-0 accent-brand";
  return (
    <div ref={box} className="sm:relative" onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); button.current?.focus(); } }}>
      <Button ref={button} variant="secondary" disabled={disabled} aria-expanded={open} aria-controls={list} className={cx(chosen.length > 0 && "border-brand! bg-brand-soft! text-brand-strong!")} onClick={() => setOpen(!open)}><Layers aria-hidden />{chosen.length ? plural(chosen.length + 1, "class", "classes") : "More classes"}<ChevronRight aria-hidden className={cx("size-4! transition-transform", open ? "-rotate-90" : "rotate-90")} /></Button>
      {open && <div id={list} role="group" aria-label="Classes that get this announcement" className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 scroll-mb-24 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-2 shadow-[0_24px_60px_-24px_rgb(15_23_42/0.45)] sm:right-auto sm:w-88">
        <div className="flex min-h-11 items-center justify-between gap-3 pl-3"><p className="text-sm text-muted">Send it to</p>{others.length > 1 && <button type="button" onClick={() => onChoose(every ? [] : others.map((c) => c.id))} className="min-h-11 rounded-xl px-3 text-sm font-medium text-brand-strong transition-colors hover:bg-sunken">{every ? "Only this class" : "Choose all"}</button>}</div>
        <label className={cx(row, "text-muted")}><input type="checkbox" checked disabled className={tick} /><span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{here}</span><span className="block text-sm">This class</span></span></label>
        {others.map((c) => <label key={c.id} className={cx(row, "cursor-pointer transition-colors hover:bg-sunken")}><input type="checkbox" checked={chosen.includes(c.id)} onChange={(e) => onChoose(e.target.checked ? [...chosen, c.id] : chosen.filter((x) => x !== c.id))} className={tick} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.name}</span><span className="block truncate text-sm text-muted">{[c.section, ...grouped(c.slots).slice(0, 1).map((g) => `${dayNames(g.days)} ${clock(g.start)}`), plural(c.students, "student")].filter(Boolean).join(", ")}</span></span></label>)}
      </div>}
    </div>
  );
}

export function Composer({ classId, name, photo, ways, calls, slots, here, others }: { /** The name of the class that is open, and the teacher's other ones. */ here: string; others: OtherClass[]; classId: string; name: string; photo?: string; /** How a Class Timing or a Class Off goes out, besides CodeCitadel itself. */ ways: string[]; /** Whether a Class Off rings phones too. */ calls: boolean; slots: Slot[] }) {
  const { pending, run } = useAction(), router = useRouter(), [text, setText] = useState(""), [type, setType] = useState<PostType>("casual"), [template, setTemplate] = useState<Template>(), [at, setAt] = useState(""), [open, setOpen] = useState(false), [also, setAlso] = useState<string[]>([]);
  const [items, setItems] = useState<Item[]>([]), [named, setNamed] = useState<Named[]>([]), [link, setLink] = useState(""), [over, setOver] = useState(false), [key, setKey] = useState("");
  const pick = useRef<HTMLInputElement>(null), box = useRef<HTMLTextAreaElement>(null), names = useRef<Mention[]>([]), count = useRef(0), nameOf = useId();
  const resource = type === "resource", links = useMemo(() => linksIn(text), [text]);
  const sending = items.some((i) => i.state === "sending"), failed = items.some((i) => i.state === "failed"), misfit = resource ? undefined : items.find((i) => i.kind !== "photo") ?? named[0];
  const unnamed = resource && (items.some((i) => !i.title.trim()) || named.some((l) => !l.label.trim())), blank = text.includes(BLANK), bare = resource ? !items.length && !named.length : !text.trim() && !items.length;
  const wrong = misfit ? "Only photos go here. Choose Resource to share files and links." : blank ? `Write the time where it says ${BLANK}.` : resource && bare ? "Add a file or a link." : unnamed ? "Give each resource a name." : "";
  const change = (k: string, next: Partial<Item>) => setItems((l) => l.map((i) => (i.key === k ? { ...i, ...next } : i)));
  const upload = (i: Pick<Item, "key" | "file" | "kind">) => { change(i.key, { state: "sending" }); send(classId, i.file, i.kind).then((id) => change(i.key, { state: "ready", id }), (e: Error) => { change(i.key, { state: "failed" }); toast.error(e.message); }); };
  function add(files: File[]) {
    if (!files.length) return;
    setOpen(true);
    const good = files.filter((f) => { const k = kindOf(f), big = k !== "photo" && f.size > FILE_MAX; if (!k) toast.error(`${f.name} can’t be shared here. Put it on Google Drive and add its link.`); else if (big) toast.error(`${f.name} is bigger than ${FILE_MB} MB. Put it on Google Drive and add its link.`); return k && !big; });
    const room = Math.max(0, MOST_FILES - items.length), fresh = good.slice(0, room).map((file): Item => { const kind = kindOf(file)!, name = file.name || "Photo"; return { key: `f${count.current++}`, name, title: plainName(name), kind, bytes: file.size, show: kind === "photo" ? URL.createObjectURL(file) : undefined, state: "sending", file }; });
    if (good.length > room) toast.error(`One announcement can hold ${MOST_FILES} files.`);
    // A PDF dropped on a quick message is a resource, so nobody has to choose that first.
    if (type === "casual" && fresh.some((i) => i.kind !== "photo")) setType("resource");
    setItems((l) => [...l, ...fresh]); fresh.forEach(upload);
  }
  const nameLink = (raw: string) => {
    const typed = raw.trim(), url = onlyLink(typed) || (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(typed) ? `https://${typed}` : "");
    if (!url) return void toast.error("That isn’t a web address. It looks like https://example.com");
    if (named.some((l) => l.url === url)) return setLink("");
    if (named.length >= MOST_LINKS) return void toast.error(`One announcement can hold ${MOST_LINKS} links.`);
    setNamed((l) => [...l, { key: `l${count.current++}`, url, label: "" }]); setLink("");
  };
  const addLink = (url: string) => { setOpen(true); if (resource) nameLink(url); else setText((t) => (t.includes(url) ? t : `${t.trimEnd()}${t.trim() ? "\n" : ""}${url}\n`)); };
  const remove = (i: Item) => { if (i.show) URL.revokeObjectURL(i.show); setItems((l) => l.filter((x) => x.key !== i.key)); };
  const clear = () => { items.forEach((i) => i.show && URL.revokeObjectURL(i.show)); setItems([]); setNamed([]); setLink(""); setText(""); setType("casual"); setTemplate(undefined); setAt(""); setKey(""); setAlso([]); setOpen(false); };

  /* The usual time on the day it goes out, for the ready words. With several classes it is only named when all of them share it. */
  const wordsOf = (t: Template, day: string, to = also) => { const [s, ...more] = [slots, ...others.filter((c) => to.includes(c.id)).map((c) => c.slots)].map((l) => slotsOn(l, day)[0]?.start); return templateText(t, s && more.every((x) => x === s) ? clock(s).replace(":00", "") : undefined); };
  const sendTo = (to: string[]) => { if (template && text === wordsOf(template, dayOf(at))) setText(wordsOf(template, dayOf(at), to)); setAlso(to); };
  function use(t: Template) {
    const words = wordsOf(t, dayOf(at)), gap = words.indexOf(BLANK); setTemplate(t); setText(words);
    // The time is selected, so typing fills it in. Without one the cursor waits at the end.
    requestAnimationFrame(() => { box.current?.focus(); box.current?.setSelectionRange(gap < 0 ? words.length : gap, gap < 0 ? words.length : gap + BLANK.length); });
  }
  const move = (next: string) => { if (template && text === wordsOf(template, dayOf(at))) setText(wordsOf(template, dayOf(next))); setAt(next); };
  const choose = (t: PostType) => { if (template && text === wordsOf(template, dayOf(at))) setText(""); setTemplate(undefined); setType(t); };

  // The whole page takes a drop, so nobody has to aim. A file that lands beside the box would otherwise replace the page.
  const latest = useRef({ add, addLink }); useEffect(() => { latest.current = { add, addLink }; });
  useEffect(() => {
    let deep = 0, inside = false;
    const ours = (e: DragEvent) => { const t = e.dataTransfer?.types ?? []; return t.includes("Files") || (!inside && t.includes("text/uri-list")); };
    const from = () => { inside = true; }, done = () => { inside = false; deep = 0; setOver(false); };
    const enter = (e: DragEvent) => { if (ours(e)) { deep++; setOver(true); } }, leave = (e: DragEvent) => { if (ours(e) && --deep <= 0) { deep = 0; setOver(false); } };
    const move = (e: DragEvent) => { if (ours(e)) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"; } };
    const drop = (e: DragEvent) => {
      if (!ours(e)) return;
      e.preventDefault(); deep = 0; setOver(false);
      const files = [...(e.dataTransfer?.files ?? [])], link = onlyLink((e.dataTransfer?.getData("text/uri-list") ?? "").split("\n").find((l) => l && !l.startsWith("#")) ?? "");
      if (files.length) latest.current.add(files); else if (link) latest.current.addLink(link);
    };
    const all = [["dragstart", from], ["dragend", done], ["dragenter", enter], ["dragleave", leave], ["dragover", move], ["drop", drop]] as [string, (e: Event) => void][];
    all.forEach(([n, f]) => window.addEventListener(n, f));
    return () => all.forEach(([n, f]) => window.removeEventListener(n, f));
  }, []);

  const kind = type === "time" ? template?.kind ?? "timing" : type;
  function post() {
    // Kept until it went through, so trying again is still the same announcement.
    const id = key || newKey(); setKey(id);
    run(() => postAnnouncement({ id: classId, also, key: id, message: text, mentions: namedIn(text, names.current), kind, at, files: items.flatMap((i) => (i.id ? [{ id: i.id, title: resource ? i.title.trim() : "" }] : [])), links: resource ? named.map(({ url, label }) => ({ url, label: label.trim() })) : [] }), () => { if (!at && callsAethria(text)) void asked({ where: "class", id: classId, then: () => router.refresh() }); clear(); });
  }
  const hint = wrong || (kind === "off" ? `Also goes out by ${listed(calls ? [...ways, "a phone call"] : ways)}.${calls ? " The call says classes are off today, so let it go out on that day, before 9 PM." : ""}`
    : kind === "timing" ? `Also goes out by ${listed(ways)}, so use it only when a class moves.${calls && !template ? " For a day without class choose Class cancelled, which rings students too." : ""}`
    : resource ? "Shows on CodeCitadel, under Resources and as a browser notification." : "Shows on CodeCitadel and as a browser notification. No email, message or call.");
  const going = [here, ...others.filter((c) => also.includes(c.id)).map((c) => c.name)];
  const label = (i: { key: string }) => `${nameOf}${i.key}`;
  return (
    <Panel className={cx("relative p-4 transition-shadow sm:p-5", over && "ring-2 ring-brand ring-offset-2 ring-offset-bg")}>
      {open && <fieldset className="mb-3 sm:pl-13"><legend className="sr-only">Type of announcement</legend><div className="flex flex-wrap gap-1.5">{(Object.keys(POST_TYPES) as PostType[]).map((k) => (
        <label key={k} className={chip}><input type="radio" name="news-type" className="sr-only" checked={type === k} disabled={pending} onChange={() => choose(k)} />{POST_TYPES[k]}</label>
      ))}</div></fieldset>}
      {open && type === "time" && <fieldset className="mb-3 sm:pl-13"><legend className="mb-1.5 text-sm text-muted">Start from ready words, then change them as you like</legend><div className="flex flex-wrap gap-2">{TEMPLATES.map((t) => (
        <label key={t.id} className={chip}><input type="radio" name="news-template" className="sr-only" checked={template?.id === t.id} disabled={pending} onChange={() => use(t)} />{t.label}</label>
      ))}</div></fieldset>}
      <div className="flex gap-3"><Avatar name={name} photo={photo} className="mt-0.5 size-10 text-sm max-sm:hidden" /><MentionBox ref={box} onName={(m) => { names.current = addName(names.current, m); }} inClass={classId} aria-label="Announcement" className="field" rows={open ? (resource ? 2 : 4) : 1} placeholder={!open || type === "casual" ? "Announce something to the class" : resource ? "Say something about it, if you like" : "What changes, and when"} value={text} onFocus={() => setOpen(true)} onText={setText} maxLength={4000}
        onPaste={(e) => { const files = [...e.clipboardData.files]; if (files.length && !e.clipboardData.getData("text/plain")) { e.preventDefault(); add(files); } }} /></div>
      {resource && (items.length > 0 || named.length > 0) && <ul aria-label="Resources to share" className="mt-3 space-y-2">
        {items.map((i) => (
          <li key={i.key} className={cx("flex items-center gap-3 rounded-2xl border p-2.5", i.state === "failed" ? "border-danger/50" : "border-line")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a picture from this device, not a page */}
            {i.kind === "photo" ? <img src={i.show} alt="" className="size-11 shrink-0 rounded-xl object-cover" /> : i.kind === "pdf" ? <PdfMark /> : <DocMark name={extOf(i.name)} />}
            <div className="min-w-0 flex-1"><label htmlFor={label(i)} className="sr-only">Name of {i.name}</label><input id={label(i)} className="field" placeholder="Name of this resource" value={i.title} maxLength={120} disabled={pending} onChange={(e) => change(i.key, { title: e.target.value })} /><p className="mt-1 truncate text-sm text-muted">{i.state === "sending" ? "Uploading" : i.state === "failed" ? "Didn’t upload" : `${i.name}, ${fmtSize(i.bytes)}`}</p></div>
            {i.state === "failed" && <button type="button" aria-label={`Upload ${i.name} again`} onClick={() => upload(i)} className="grid size-10 shrink-0 place-items-center rounded-full bg-danger text-white"><RefreshCw className="size-4" /></button>}
            <button type="button" aria-label={`Remove ${i.name}`} disabled={pending} onClick={() => remove(i)} className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4" /></button>
          </li>
        ))}
        {named.map((l) => (
          <li key={l.key} className="flex items-center gap-3 rounded-2xl border border-line p-2.5">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Link2 className="size-5" /></span>
            <div className="min-w-0 flex-1"><label htmlFor={label(l)} className="sr-only">Name of the link {l.url}</label><input id={label(l)} autoFocus className="field" placeholder={youtubeId(l.url) ? "Name of this video" : "Name of this link"} value={l.label} maxLength={120} disabled={pending} onChange={(e) => setNamed((all) => all.map((x) => (x.key === l.key ? { ...x, label: e.target.value } : x)))} /><p className="mt-1 truncate text-sm text-muted">{l.url}</p></div>
            <button type="button" aria-label={`Remove ${l.label || l.url}`} disabled={pending} onClick={() => setNamed((all) => all.filter((x) => x.key !== l.key))} className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4" /></button>
          </li>
        ))}
      </ul>}
      {!resource && (items.length > 0 || named.length > 0) && <ul aria-label="Files to share" className="mt-3 flex flex-wrap gap-2 sm:pl-13">{items.map((i) => (
        <li key={i.key} className={cx("relative overflow-hidden rounded-2xl border bg-surface", i.state === "failed" || i.kind !== "photo" ? "border-danger/50" : "border-line", i.kind !== "photo" ? "flex w-full max-w-xs items-center gap-3 p-2.5 pr-12" : "size-24")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
          {i.kind !== "photo" ? <><DocMark name={extOf(i.name)} className="size-10" /><span className="min-w-0 truncate text-sm font-medium">{i.name}</span></> : <img src={i.show} alt={i.name} className={cx("size-full object-cover transition-opacity", i.state !== "ready" && "opacity-50")} />}
          {i.kind === "photo" && i.state === "sending" && <span role="status" className="absolute inset-x-0 bottom-0 bg-surface/90 py-0.5 text-center text-sm">Uploading</span>}
          {i.kind === "photo" && i.state === "failed" && <button type="button" aria-label={`Upload ${i.name} again`} onClick={() => upload(i)} className="absolute inset-0 m-auto grid size-10 place-items-center rounded-full bg-danger text-white"><RefreshCw className="size-4" /></button>}
          <button type="button" aria-label={`Remove ${i.name}`} disabled={pending} onClick={() => remove(i)} className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-ink/70 text-surface hover:bg-ink pointer-coarse:size-9"><X className="size-4" /></button>
        </li>
      ))}{named.map((l) => <li key={l.key} className="relative flex w-full max-w-xs items-center gap-3 rounded-2xl border border-danger/50 p-2.5 pr-12"><Link2 aria-hidden className="size-5 shrink-0 text-muted" /><span className="min-w-0 truncate text-sm font-medium">{l.label || l.url}</span><button type="button" aria-label={`Remove ${l.label || l.url}`} disabled={pending} onClick={() => setNamed((all) => all.filter((x) => x.key !== l.key))} className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-ink/70 text-surface hover:bg-ink pointer-coarse:size-9"><X className="size-4" /></button></li>)}</ul>}
      {!resource && links.length > 0 && <div className="sm:pl-13"><PostLinks links={links} /></div>}
      {open && resource && <form className="mt-3 flex gap-2 sm:pl-13" onSubmit={(e) => { e.preventDefault(); nameLink(link); }}><input className="field" type="text" inputMode="url" autoComplete="off" aria-label="Link to add" placeholder="Paste a link" value={link} maxLength={1000} disabled={pending} onChange={(e) => setLink(e.target.value)} /><Button type="submit" variant="secondary" disabled={pending || !link.trim()}>Add link</Button></form>}
      {open && at && <div className="mt-3 flex flex-wrap items-end gap-2 sm:pl-13"><label className="min-w-0 flex-1 basis-56"><span className="mb-1.5 block text-sm font-medium">Goes out on</span><input type="datetime-local" className="field" value={at} min={soonest()} max={farthest()} required disabled={pending} onChange={(e) => e.target.value && move(e.target.value)} /></label><Button variant="quiet" disabled={pending} onClick={() => move("")}>Send now instead</Button></div>}
      {open && <p aria-live="polite" className={cx("mt-3 text-sm sm:pl-13", misfit ? "text-danger" : "text-muted")}>{hint}{also.length > 0 && <span className="mt-1 block font-medium text-ink">Goes to {going.length} classes: {going.join(" · ")}</span>}</p>}
      {open && <div className="relative mt-3 flex flex-wrap items-center gap-2 sm:pl-13">
        <input ref={pick} type="file" multiple hidden accept={resource ? ACCEPT : "image/*"} onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        <Button variant="secondary" disabled={pending} onClick={() => pick.current?.click()}>{resource ? <Upload aria-hidden /> : <ImagePlus aria-hidden />}{resource ? "Upload files" : "Photo"}</Button>
        {!at && <Button variant="secondary" disabled={pending} onClick={() => move(tomorrow())}><CalendarClock aria-hidden />Schedule</Button>}
        {others.length > 0 && <ClassPicker here={here} others={others} chosen={also} disabled={pending} onChoose={sendTo} />}
        <div className="ml-auto flex gap-2"><Button variant="quiet" disabled={pending} onClick={clear}>Cancel</Button><Button disabled={pending || sending || failed || Boolean(wrong) || bare} onClick={post}>{sending ? "Uploading" : at ? "Schedule it" : "Post"}</Button></div>
      </div>}
      {over && <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center rounded-[inherit] bg-brand-soft/95"><p className="flex items-center gap-3 text-center text-lg font-semibold text-brand-strong"><ImagePlus className="size-6" />Drop it here<span className="font-normal text-muted max-sm:hidden">Photos, files or a link</span></p></div>}
    </Panel>
  );
}
