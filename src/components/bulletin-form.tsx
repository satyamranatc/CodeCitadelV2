"use client";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { BULLETIN_KINDS, bulletinLinks, bulletinPhoto, DAY, DAY_CHOICES, endOf, MESSAGE_MAX, MOST_BULLETIN_LINKS, MOST_DAYS, MOST_PHOTOS, TITLE_MAX, windowWords, type BulletinKind, type BulletinPhoto, type BulletinRow } from "@/lib/bulletins";
import { dayKey, fromLocalInput, plural, toLocalInput } from "@/lib/format";
import { newKey } from "@/lib/new-key";
import { isPhoto, onlyLink } from "@/lib/post-files";
import { shrink } from "@/lib/shrink";
import { deleteBulletin, endBulletin, saveBulletin } from "@/server/actions/bulletins";
import { BulletinCard, KIND_ICON, KindMark } from "./bulletins";
import { Chips } from "./chips";
import { ActionButton, LinkFields, useAction } from "./client";
import { ImagePlus, Pencil, RefreshCw, Trash2, X } from "./icons";
import { Badge, Button, Check, cx, Field, LinkButton, Meter, Panel } from "./ui";

/** A photo starts travelling the moment it is added, so Publish is quick. `show` is the picture on this device until then. */
interface Item { key: string; name: string; show: string; width: number; height: number; state: "ready" | "sending" | "failed"; id?: string; file?: File }
async function send(file: File): Promise<BulletinPhoto> {
  const p = await shrink(file, 1600, 600_000).catch(() => { throw new Error("That photo couldn’t be opened. Try a JPEG or PNG."); }), form = new FormData();
  form.set("file", new Blob([Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0))], { type: "image/jpeg" }), "photo.jpg"); form.set("width", String(p.width)); form.set("height", String(p.height));
  const r = await fetch("/api/announcements/photos", { method: "POST", body: form }), body = (await r.json().catch(() => ({}))) as Partial<BulletinPhoto> & { message?: string };
  if (!r.ok || !body.id) throw new Error(body.message ?? "That photo didn’t arrive. Check your connection and try again.");
  return { id: body.id, width: body.width ?? p.width, height: body.height ?? p.height };
}
const fullUrl = (s: string) => onlyLink(s) || (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s.trim()) ? `https://${s.trim()}` : s.trim());

/** Writes an announcement for every student, or changes one. Beside it stands what students will see. */
export function BulletinForm({ value, name }: { value?: BulletinRow; name: string }) {
  const { pending, run } = useAction(), router = useRouter(), was = value?.phase;
  const [kind, setKind] = useState<BulletinKind>(value?.kind ?? "news"), [title, setTitle] = useState(value?.title ?? ""), [message, setMessage] = useState(value?.message ?? ""), [links, setLinks] = useState(value?.links ?? []);
  const [items, setItems] = useState<Item[]>(() => (value?.photos ?? []).map((p) => ({ key: p.id, name: "Photo", show: bulletinPhoto(p.id, 480), width: p.width, height: p.height, state: "ready", id: p.id })));
  // One that waits keeps its times. One that ended starts from nothing, as if it were new.
  const planned = was === "planned", [when, setWhen] = useState<"now" | "later">(planned ? "later" : "now"), [from, setFrom] = useState(planned ? toLocalInput(value!.from) : ""), keeps = planned || was === "live";
  const [stays, setStays] = useState<"days" | "date">(keeps ? "date" : "days"), [days, setDays] = useState("7"), [until, setUntil] = useState(keeps ? toLocalInput(value!.until) : ""), [again, setAgain] = useState(false), [over, setOver] = useState(false);
  const pick = useRef<HTMLInputElement>(null), count = useRef(0), key = useRef(""), [opened] = useState(() => Date.now());

  const change = (k: string, next: Partial<Item>) => setItems((l) => l.map((i) => (i.key === k ? { ...i, ...next } : i)));
  const upload = (i: Pick<Item, "key"> & { file: File }) => { change(i.key, { state: "sending" }); send(i.file).then((p) => change(i.key, { ...p, state: "ready" }), (e: Error) => { change(i.key, { state: "failed" }); toast.error(e.message); }); };
  function add(files: File[]) {
    const good = files.filter((f) => isPhoto(f) || void toast.error(`${f.name} isn’t a photo. Put it on Google Drive and add its link.`)), room = Math.max(0, MOST_PHOTOS - items.length);
    if (good.length > room) toast.error(`One announcement can hold ${MOST_PHOTOS} photos.`);
    const fresh = good.slice(0, room).map((file) => ({ key: `f${count.current++}`, name: file.name || "Photo", show: URL.createObjectURL(file), width: 0, height: 0, state: "sending" as const, file }));
    setItems((l) => [...l, ...fresh]); fresh.forEach(upload);
  }
  const remove = (i: Item) => { if (i.file) URL.revokeObjectURL(i.show); setItems((l) => l.filter((x) => x.key !== i.key)); };

  const nDays = Number(days), start = was === "live" ? +new Date(value!.from) : when === "later" && from ? +fromLocalInput(from) : opened, counted = was === "live" ? opened : start;
  const end = stays === "days" ? (Number.isInteger(nDays) && nDays >= 1 && nDays <= MOST_DAYS ? +endOf(counted, nDays) : NaN) : until ? +fromLocalInput(until) : NaN;
  const sending = items.some((i) => i.state === "sending"), failed = items.some((i) => i.state === "failed");
  const wrong = !title.trim() ? "Write a title first." : when === "later" && was !== "live" && !from ? "Choose when it starts." : Number.isNaN(end) ? (stays === "days" ? `Write a number of days from 1 to ${MOST_DAYS}.` : "Choose when it ends.") : end <= Math.max(start, opened) ? "The end has to be later than the start." : failed ? "A photo didn’t upload. Try it again or remove it." : "";
  const shown = useMemo(() => { const named = links.map((l) => ({ ...l, url: fullUrl(l.url) })).filter((l) => onlyLink(l.url)); return bulletinLinks({ links: named, message }); }, [links, message]);
  const photos = items.map((i) => ({ id: i.key, width: i.width || 4, height: i.height || 3 })), pictures = new Map(items.map((i) => [i.key, i.show]));

  function save() {
    key.current ||= value?.id ?? newKey();
    run(() => saveBulletin({ id: key.current, fresh: !value, kind, title, message, links: links.filter((l) => l.url.trim()).map((l) => ({ label: l.label.trim(), url: fullUrl(l.url) })), photos: items.flatMap((i) => i.id ?? []), from: when === "later" && was !== "live" ? from : "", days: stays === "days" ? nDays : null, until: stays === "date" ? until : "", again }), () => router.push("/desk/announcements"));
  }
  const later = when === "later" && was !== "live" && start > opened;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form className="min-w-0 space-y-7" onSubmit={(e) => { e.preventDefault(); if (wrong) toast.error(wrong); else save(); }}>
        <Chips label="What is it?" value={kind} onChange={setKind} items={(Object.keys(BULLETIN_KINDS) as BulletinKind[]).map((k) => { const Icon = KIND_ICON[k]; return [k, <><Icon aria-hidden />{BULLETIN_KINDS[k]}</>] as const; })} hint={kind === "important" ? "Important ones always stand first. Keep it for what every student has to know." : undefined} />
        <Field label="Title"><input className="field" value={title} maxLength={TITLE_MAX} placeholder="Python workshop this Saturday" onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Message (optional)" hint="Put **two stars** around words to make them bold, and start lines with - for a list."><textarea className="field min-h-36" rows={6} value={message} maxLength={MESSAGE_MAX} onChange={(e) => setMessage(e.target.value)} onPaste={(e) => { const files = [...e.clipboardData.files]; if (files.length && !e.clipboardData.getData("text/plain")) { e.preventDefault(); add(files); } }} /></Field>

        <div onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]); }}>
          <p className="mb-2 font-medium">Photos</p>
          <ul className="flex flex-wrap gap-2.5">
            {items.map((i) => (
              <li key={i.key} className={cx("relative size-28 overflow-hidden rounded-2xl border bg-sunken", i.state === "failed" ? "border-danger" : "border-line")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a picture from this device, or one only staff may see yet */}
                <img src={i.show} alt={i.name} className={cx("size-full object-cover transition-opacity", i.state !== "ready" && "opacity-50")} />
                {i.state === "sending" && <span role="status" className="absolute inset-x-0 bottom-0 bg-surface/90 py-0.5 text-center text-sm">Uploading</span>}
                {i.state === "failed" && i.file && <button type="button" aria-label={`Upload ${i.name} again`} onClick={() => upload({ key: i.key, file: i.file! })} className="absolute inset-0 m-auto grid size-11 place-items-center rounded-full bg-danger text-white"><RefreshCw className="size-4.5" /></button>}
                <button type="button" aria-label={`Remove ${i.name}`} onClick={() => remove(i)} className="absolute top-1 right-1 grid size-9 place-items-center rounded-full bg-ink/70 text-surface hover:bg-ink pointer-coarse:size-11"><X className="size-4" /></button>
              </li>
            ))}
            {items.length < MOST_PHOTOS && <li><button type="button" onClick={() => pick.current?.click()} className={cx("grid h-28 place-content-center justify-items-center gap-1.5 rounded-2xl border border-dashed px-5 text-center font-medium transition-colors", over ? "border-brand bg-brand-soft text-brand-strong" : "border-line-strong text-muted hover:border-brand hover:text-brand-strong")}><ImagePlus aria-hidden className="size-6" />{over ? "Drop it here" : items.length ? "Add another" : "Add a photo or poster"}</button></li>}
          </ul>
          <input ref={pick} type="file" accept="image/*" multiple hidden onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </div>
        <LinkFields value={links} onChange={setLinks} most={MOST_BULLETIN_LINKS} />

        <Panel className="space-y-6 p-5">
          {was === "live" ? <p className="font-medium">Students see it already. You can change until when.</p> : <div className="space-y-3">
            <Chips label="Starts" value={when} onChange={(w) => { setWhen(w); if (w === "later" && !from) setFrom(`${dayKey(Date.now() + DAY)}T08:00`); }} items={[["now", "Now"], ["later", "On a day I choose"]]} />
            {when === "later" && <input type="datetime-local" aria-label="Starts on" className="field sm:max-w-72" value={from} min={toLocalInput(new Date(opened))} onChange={(e) => setFrom(e.target.value)} />}
          </div>}
          <div className="space-y-3">
            <Chips label="Shows" value={stays} onChange={(s) => { setStays(s); if (s === "date" && !until) setUntil(`${dayKey(counted + 7 * DAY)}T23:59`); }} items={[["days", "For some days"], ["date", "Until a day I choose"]]} />
            {stays === "days" ? <div className="flex flex-wrap items-center gap-2">{DAY_CHOICES.map((d) => <button key={d} type="button" aria-pressed={nDays === d} onClick={() => setDays(String(d))} className={cx("num min-h-11 min-w-11 rounded-lg border px-3 font-medium transition-colors", nDays === d ? "border-brand bg-brand-soft text-brand-strong" : "border-line-strong text-muted hover:text-ink")}>{d}</button>)}<label className="flex items-center gap-2"><span className="sr-only">Number of days</span><input type="number" inputMode="numeric" min={1} max={MOST_DAYS} className="field num w-20!" value={days} onChange={(e) => setDays(e.target.value)} /><span>{nDays === 1 ? "day" : "days"}</span></label></div>
              : <input type="datetime-local" aria-label="Ends on" className="field sm:max-w-72" value={until} min={toLocalInput(new Date(counted))} onChange={(e) => setUntil(e.target.value)} />}
          </div>
          {was === "live" && value!.reads > 0 && <Check checked={again} onChange={(e) => setAgain(e.target.checked)} label="Show it as new again" hint={`${plural(value!.reads, "student")} read it already. Tick this if something important changed.`} />}
          <p aria-live="polite" className="text-muted">{Number.isNaN(end) || wrong.startsWith("The end") ? wrong : `${windowWords({ from: new Date(start), until: new Date(end) }, opened)}. Then it goes away by itself.`}</p>
        </Panel>
        <div className="flex flex-wrap justify-end gap-2"><LinkButton variant="quiet" href="/desk/announcements">Cancel</LinkButton><Button type="submit" disabled={pending || sending}>{sending ? "Uploading the photo" : pending ? "Saving" : later ? "Schedule it" : was === "live" ? "Save" : "Publish"}</Button></div>
      </form>
      <aside className="min-w-0 xl:sticky xl:top-9"><h2 className="mb-3 text-base!">What students will see</h2><BulletinCard sample b={{ kind, title, message, links: shown, photos, by: value?.by ?? name, from: new Date(start).toISOString(), until: new Date(Number.isNaN(end) ? opened + 7 * DAY : end).toISOString() }} src={(id) => pictures.get(id) ?? ""} /></aside>
    </div>
  );
}

const PHASE = { live: ["brand", "Showing now"], planned: ["gold", "Scheduled"], over: ["neutral", "Ended"] } as const;
/** One announcement in the list of those who write them. */
export function BulletinItem({ b, students }: { b: BulletinRow; students: number }) {
  const photo = b.photos[0], share = students ? Math.min(100, Math.round((b.reads / students) * 100)) : 0, [tone, word] = PHASE[b.phase];
  return (
    <li className="border-t border-line p-4 first:border-0 sm:p-5">
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- only people who are signed in may see it */}
        {photo ? <img src={bulletinPhoto(photo.id, 480)} alt="" loading="lazy" className={cx("size-14 shrink-0 rounded-xl object-cover", b.phase === "over" && "opacity-60")} /> : <KindMark kind={b.kind} className="size-14" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><h3 className="text-base! break-words">{b.title}</h3><Badge tone={tone}>{word}</Badge>{b.kind === "important" && <Badge tone="danger">Important</Badge>}</div>
          <p className="text-sm text-muted">{windowWords(b)}, by {b.by}</p>
          {b.phase !== "planned" && <div className="mt-2.5 flex max-w-sm items-center gap-3"><Meter value={share} label={`${share}% of students read it`} /><span className="num shrink-0 text-sm text-muted">{Math.min(b.reads, students)} of {plural(students, "student")} read it</span></div>}
        </div>
      </div>
      {b.mine && <div className="mt-3 flex flex-wrap gap-1 sm:pl-18">
        <LinkButton variant="secondary" size="sm" href={`/desk/announcements/${b.id}`} className="pointer-coarse:min-h-11"><Pencil aria-hidden />{b.phase === "over" ? "Show it again" : "Change"}</LinkButton>
        {b.phase === "live" && <ActionButton variant="quiet" size="sm" className="pointer-coarse:min-h-11" action={() => endBulletin({ id: b.id })} confirm={{ title: "Stop showing it?", body: "Students won’t see it on their home page any more. It stays in this list, so you can show it again.", cta: "Stop showing it" }}>Stop showing</ActionButton>}
        <ActionButton variant="quiet" size="sm" className="pointer-coarse:min-h-11" action={() => deleteBulletin({ id: b.id })} confirm={{ title: "Delete this announcement?", body: `“${b.title}” and its photos are removed for everybody. This can’t be undone.`, cta: "Delete" }}><Trash2 aria-hidden />Delete</ActionButton>
      </div>}
    </li>
  );
}
