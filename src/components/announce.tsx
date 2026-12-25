"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { NEWS_KIND_IDS, NEWS_KINDS, type NewsKind } from "@/lib/announcement";
import { FILE_MAX, FILE_MB, fileUrl, fmtSize, isPdf, isPhoto, linksIn, MOST_FILES, onlyLink } from "@/lib/post-files";
import { shrink } from "@/lib/shrink";
import { postAnnouncement } from "@/server/actions/classes";
import { useAction } from "./client";
import { ImagePlus, RefreshCw, X } from "./icons";
import { PdfMark, PostLinks } from "./post-files";
import { Avatar, Button, cx, Panel } from "./ui";

/** One thing being shared. It starts travelling the moment it is dropped, so Post is quick. */
interface Item { key: string; name: string; pdf: boolean; bytes: number; show?: string; state: "sending" | "ready" | "failed"; id?: string; file: File }
const words = "Photos, PDFs or a link";
/** A photo is made small enough for a phone but large enough to read a whiteboard. */
async function send(classId: string, file: File, pdf: boolean) {
  const form = new FormData();
  if (pdf) form.set("file", file, file.name);
  else {
    const p = await shrink(file, 2000, 700_000).catch(() => { throw new Error("That photo couldn’t be opened. Try a JPEG or PNG."); });
    form.set("file", new Blob([Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0))], { type: "image/jpeg" }), file.name || "Photo"); form.set("width", String(p.width)); form.set("height", String(p.height));
  }
  const r = await fetch(fileUrl(classId, "").slice(0, -1), { method: "POST", body: form }), body = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!r.ok || !body.id) throw new Error(body.message ?? "That file didn’t arrive. Check your connection and try again.");
  return body.id;
}

export function Composer({ classId, name, photo, ways }: { classId: string; name: string; photo?: string; /** How a Class Timing goes out, besides CodeCitadel itself. */ ways: string[] }) {
  const { pending, run } = useAction(), [text, setText] = useState(""), [kind, setKind] = useState<NewsKind>(), [open, setOpen] = useState(false), [items, setItems] = useState<Item[]>([]), [over, setOver] = useState(false), pick = useRef<HTMLInputElement>(null), box = useRef<HTMLTextAreaElement>(null), count = useRef(0);
  const links = useMemo(() => linksIn(text), [text]), sending = items.some((i) => i.state === "sending"), failed = items.some((i) => i.state === "failed");
  const change = (key: string, next: Partial<Item>) => setItems((l) => l.map((i) => (i.key === key ? { ...i, ...next } : i)));
  const upload = (i: Pick<Item, "key" | "file" | "pdf">) => { change(i.key, { state: "sending" }); send(classId, i.file, i.pdf).then((id) => change(i.key, { state: "ready", id }), (e: Error) => { change(i.key, { state: "failed" }); toast.error(e.message); }); };
  function add(files: File[]) {
    if (!files.length) return;
    setOpen(true);
    const good = files.filter((f) => { const pdf = isPdf(f), ok = pdf || isPhoto(f); if (!ok) toast.error(`${f.name} isn’t a photo or a PDF. Put it on Google Drive and paste its link.`); else if (pdf && f.size > FILE_MAX) toast.error(`${f.name} is bigger than ${FILE_MB} MB. Put it on Google Drive and paste its link.`); return ok && !(pdf && f.size > FILE_MAX); });
    const room = Math.max(0, MOST_FILES - items.length), fresh = good.slice(0, room).map((file): Item => { const pdf = isPdf(file); return { key: `f${count.current++}`, name: file.name || "Photo", pdf, bytes: file.size, show: pdf ? undefined : URL.createObjectURL(file), state: "sending", file }; });
    if (good.length > room) toast.error(`One announcement can hold ${MOST_FILES} files.`);
    setItems((l) => [...l, ...fresh]); fresh.forEach(upload);
  }
  const addLink = (url: string) => { setOpen(true); setText((t) => (t.includes(url) ? t : `${t.trimEnd()}${t.trim() ? "\n" : ""}${url}\n`)); };
  const remove = (i: Item) => { if (i.show) URL.revokeObjectURL(i.show); setItems((l) => l.filter((x) => x.key !== i.key)); };
  const clear = () => { items.forEach((i) => i.show && URL.revokeObjectURL(i.show)); setItems([]); setText(""); setKind(undefined); setOpen(false); };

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

  const post = () => (!kind ? void toast.error("Choose a type first: Resource, Casual or Class Timing.") : run(() => postAnnouncement({ id: classId, message: text, kind, files: items.flatMap((i) => i.id ?? []) }), clear));
  return (
    <Panel className={cx("relative p-4 transition-shadow sm:p-5", over && "ring-2 ring-brand ring-offset-2 ring-offset-bg")}>
      <div className="flex gap-3"><Avatar name={name} photo={photo} className="mt-0.5 size-10 text-sm max-sm:hidden" /><textarea ref={box} aria-label="Announcement" className="field" rows={open ? 4 : 1} placeholder="Announce something to the class" value={text} onFocus={() => setOpen(true)} onChange={(e) => setText(e.target.value)} maxLength={4000}
        onPaste={(e) => { const files = [...e.clipboardData.files]; if (files.length && !e.clipboardData.getData("text/plain")) { e.preventDefault(); add(files); } }} /></div>
      {items.length > 0 && <ul aria-label="Files to share" className="mt-3 flex flex-wrap gap-2 sm:pl-13">{items.map((i) => (
        <li key={i.key} className={cx("relative overflow-hidden rounded-2xl border bg-surface", i.state === "failed" ? "border-danger/50" : "border-line", i.pdf ? "flex w-full max-w-xs items-center gap-3 p-2.5 pr-12" : "size-24")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a picture from this device, not a page */}
          {i.pdf ? <><PdfMark className="size-10" /><span className="min-w-0"><span className="block truncate text-sm font-medium">{i.name}</span><span className="block text-sm text-muted">{i.state === "sending" ? "Uploading" : i.state === "failed" ? "Didn’t upload" : fmtSize(i.bytes)}</span></span></> : <img src={i.show} alt={i.name} className={cx("size-full object-cover transition-opacity", i.state !== "ready" && "opacity-50")} />}
          {!i.pdf && i.state === "sending" && <span role="status" className="absolute inset-x-0 bottom-0 bg-surface/90 py-0.5 text-center text-sm">Uploading</span>}
          {i.state === "failed" && <button type="button" aria-label={`Upload ${i.name} again`} onClick={() => upload(i)} className={cx("grid place-items-center rounded-full bg-danger text-white", i.pdf ? "ml-auto size-8 shrink-0" : "absolute inset-0 m-auto size-10")}><RefreshCw className="size-4" /></button>}
          <button type="button" aria-label={`Remove ${i.name}`} disabled={pending} onClick={() => remove(i)} className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-ink/70 text-surface hover:bg-ink pointer-coarse:size-9"><X className="size-4" /></button>
        </li>
      ))}</ul>}
      {links.length > 0 && <div className="sm:pl-13"><PostLinks links={links} /></div>}
      {open && <fieldset className="mt-3 sm:pl-13"><legend className="sr-only">Type of announcement</legend><div className="flex flex-wrap gap-2">{NEWS_KIND_IDS.map((k) => (
        <label key={k} className="flex min-h-10 cursor-pointer items-center rounded-full border border-line px-4 text-sm font-medium text-muted transition-colors hover:text-ink has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand pointer-coarse:min-h-11"><input type="radio" name="news-kind" className="sr-only" checked={kind === k} disabled={pending} onChange={() => setKind(k)} />{NEWS_KINDS[k]}</label>
      ))}</div><p aria-live="polite" className="mt-2 text-sm text-muted">{!kind ? "Choose a type." : kind === "timing" ? `Also goes out by ${ways.join(", ").replace(/, ([^,]*)$/, " and $1")}, so use it only when a class moves.` : "Shows on CodeCitadel and as a browser notification. No email, message or call."}</p></fieldset>}
      {open && <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-13">
        <input ref={pick} type="file" multiple hidden accept="image/*,application/pdf,.pdf" onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        <Button variant="secondary" disabled={pending} onClick={() => pick.current?.click()}><ImagePlus aria-hidden />Photo or PDF</Button>
        <span className="text-sm text-muted max-lg:hidden">or drop it anywhere on this page</span>
        <div className="ml-auto flex gap-2"><Button variant="quiet" disabled={pending} onClick={clear}>Cancel</Button><Button disabled={pending || sending || failed || (!text.trim() && !items.length)} onClick={post}>{sending ? "Uploading" : "Post"}</Button></div>
      </div>}
      {over && <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center rounded-[inherit] bg-brand-soft/95"><p className="flex items-center gap-3 text-center text-lg font-semibold text-brand-strong"><ImagePlus className="size-6" />Drop it here<span className="font-normal text-muted max-sm:hidden">{words}</span></p></div>}
    </Panel>
  );
}
