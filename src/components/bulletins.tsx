"use client";
import { useEffect, useState } from "react";
import { BULLETIN_KINDS, bulletinPhoto, KIND_TONE, type BulletinKind, type BulletinView } from "@/lib/bulletins";
import { fmtAgo, fmtDateTime, plural } from "@/lib/format";
import { readBulletin } from "@/server/actions/bulletins";
import { RichText } from "./community";
import { CalendarClock, Check, ChevronRight, Flag, Megaphone, Sun } from "./icons";
import { PhotoViewer, PostLinks } from "./post-files";
import { RoadArt } from "./roadmap-art";
import { Badge, Button, cx, Panel } from "./ui";
import { Words } from "./words";

export const KIND_ICON = { news: Megaphone, event: CalendarClock, holiday: Sun, important: Flag } as const;
const SOFT = { brand: "bg-brand-soft text-brand-strong", gold: "bg-gold-soft text-gold", danger: "bg-danger-soft text-danger" };
/** What kind of news it is, seen before a word is read. */
export const KindMark = ({ kind, className = "size-11" }: { kind: BulletinKind; className?: string }) => { const Icon = KIND_ICON[kind]; return <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-xl [&>svg]:size-1/2", SOFT[KIND_TONE[kind]], className)}><Icon /></span>; };

/** More than this is folded until somebody wants to read it, so Home stays Home. */
const LONG = 420, LINES = 7;
const isLong = (s: string) => s.length > LONG || s.split("\n").length > LINES;
const alt = (b: Pick<BulletinView, "title">, i: number, n: number) => (n > 1 ? `${b.title}, photo ${i + 1}` : b.title);

/** One announcement, as students see it. The form shows the same one while it is being written. */
export function BulletinCard({ b, src = bulletinPhoto, onRead, again, sample, className }: { b: Omit<BulletinView, "read" | "id">; /** Where a photo comes from. The form shows pictures from this device. */ src?: (id: string, w?: 480 | 960) => string; onRead?: () => void; /** They read it before, and opened it again. */ again?: boolean; /** Only shown, not used. */ sample?: boolean; className?: string }) {
  const [at, setAt] = useState<number | null>(null), [all, setAll] = useState(false), long = isLong(b.message), [first, ...rest] = b.photos, wide = first && first.width >= first.height * 1.2;
  const photo = (p: (typeof b.photos)[number], i: number, cls: string, w: 480 | 960) => (
    <button key={p.id} type="button" onClick={() => setAt(i)} aria-label={`Open ${alt(b, i, b.photos.length)}`} className={cx("block cursor-zoom-in overflow-hidden bg-sunken", cls)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- only people who are signed in may see it, so it can't go through the image optimizer */}
      <img src={src(p.id, w)} alt={alt(b, i, b.photos.length)} width={p.width} height={p.height} decoding="async" className={cx("size-full", i > 0 || wide ? "object-cover" : "object-contain")} />
    </button>
  );
  return (
    <Panel aria-label={`Announcement: ${b.title || "no title yet"}`} className={cx("@container min-w-0 overflow-hidden", className)}>
      <div className={cx("grid h-full grid-cols-1", first ? "@2xl:grid-cols-[minmax(0,1fr)_42%]" : "@2xl:grid-cols-[minmax(0,1fr)_13rem]")}>
        {/* A poster stands upright, so it is shown whole. A photo fills its side of the card. */}
        {first && <div className={cx("relative @2xl:order-2 @2xl:min-h-72", wide ? "aspect-video @2xl:aspect-auto" : "h-80 @2xl:h-auto")}>{photo(first, 0, "absolute inset-0 size-full", 960)}</div>}
        {/* Without a photo somebody still calls it out. Only where there is room for it. */}
        {!first && <div aria-hidden className={cx("hidden place-items-center @2xl:order-2 @2xl:grid", SOFT[KIND_TONE[b.kind]])}><RoadArt name="horn" className="size-32" /></div>}
        <div className="flex min-w-0 flex-col p-5 @2xl:p-7">
          <div className="flex items-center gap-3"><KindMark kind={b.kind} /><p className="min-w-0 leading-snug"><span className="block font-medium">{BULLETIN_KINDS[b.kind]}</span><span className="block truncate text-sm text-muted" suppressHydrationWarning>From {b.by}{!sample && `, ${fmtAgo(b.from)}`}</span></p></div>
          <h2 className={cx("mt-4 text-[1.375rem] leading-tight text-balance break-words @2xl:text-2xl", !b.title && "text-muted")}>{b.title ? <Words text={b.title} /> : "Your title"}</h2>
          {b.message && <div className={cx("relative mt-2.5", long && !all && "max-h-44 overflow-hidden [mask-image:linear-gradient(to_bottom,black_65%,transparent)]")}><RichText text={b.message} className="max-w-[65ch]" /></div>}
          {long && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="tap mt-2 self-start font-medium text-brand-strong hover:underline">{all ? "Show less" : "Read all of it"}</button>}
          {rest.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{rest.map((p, i) => photo(p, i + 1, "h-20 w-28 rounded-xl border border-line", 480))}</div>}
          <PostLinks links={b.links} />
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5">{onRead && <Button variant="secondary" onClick={onRead}>{!again && <Check aria-hidden />}{again ? "Close" : "Got it"}</Button>}<p className="text-sm text-muted">Shows until {fmtDateTime(b.until)}</p></div>
        </div>
      </div>
      <PhotoViewer photos={b.photos.map((p, i) => ({ src: src(p.id), name: alt(b, i, b.photos.length) }))} at={at} onAt={setAt} />
    </Panel>
  );
}

/** The top of a student's Home. What they haven't read stands there large. Once it is read it folds into one line, and can still be opened until it ends. */
export function BulletinBoard({ items: given, className }: { items: BulletinView[]; className?: string }) {
  const [read, setRead] = useState<Record<string, true>>({}), [ended, setEnded] = useState<Record<string, true>>({}), [picked, setPicked] = useState<string | null>(null);
  // A page left open lets go of an announcement at its minute, without asking the server.
  useEffect(() => {
    const left = given.map((b) => [b.id, +new Date(b.until) - Date.now()] as const).filter(([, ms]) => ms < 2_000_000_000);
    const timers = left.map(([id, ms]) => setTimeout(() => setEnded((e) => ({ ...e, [id]: true })), Math.max(0, ms)));
    return () => timers.forEach(clearTimeout);
  }, [given]);
  const items = given.filter((b) => !ended[b.id]), isRead = (b: BulletinView) => b.read || Boolean(read[b.id]), fresh = items.filter((b) => !isRead(b));
  if (!items.length) return null;
  const now = items.find((b) => b.id === picked) ?? fresh[0], first = items[0]!;
  // Counted as read at once. If that doesn't reach the server, it is simply new again on the next visit.
  const got = (b: BulletinView) => { setRead((r) => ({ ...r, [b.id]: true })); setPicked(null); if (!isRead(b)) void readBulletin({ id: b.id }).catch(() => {}); };
  const line = (b: BulletinView) => <><KindMark kind={b.kind} className="size-10" /><span className="min-w-0 flex-1 leading-snug"><span className={cx("line-clamp-2 break-words", isRead(b) ? "font-medium" : "font-semibold")}><Words text={b.title} /></span><span className="block text-sm text-muted">{isRead(b) ? "You read it" : `New, from ${b.by}`}</span></span></>;
  if (!now) return (
    <section aria-label="Announcements" className={className}><Panel className="overflow-hidden"><button type="button" onClick={() => setPicked(first.id)} className="group flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-sunken sm:px-5"><KindMark kind={first.kind} className="size-10" /><span className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium"><Words text={first.title} /></span><span className="block text-sm text-muted">{items.length > 1 ? `${plural(items.length, "announcement")}, all read` : "Announcement, read"}</span></span><ChevronRight aria-hidden className="size-4.5 shrink-0 rotate-90 text-line-strong group-hover:text-brand" /></button></Panel></section>
  );
  const others = items.filter((b) => b.id !== now.id), unread = others.filter((b) => !isRead(b)).length;
  return (
    <section aria-label="Announcements" className={cx("grid grid-cols-[minmax(0,1fr)] gap-3 lg:gap-5", others.length > 0 && "lg:grid-cols-[minmax(0,1fr)_19rem]", className)}>
      <BulletinCard key={now.id} b={now} again={isRead(now)} onRead={() => got(now)} className="animate-[fade_300ms_ease-out]" />
      {others.length > 0 && <Panel className="self-start overflow-hidden"><h2 className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 text-base!">More announcements{unread > 0 && <Badge tone="brand">{unread} new</Badge>}</h2><ul>{others.map((b) => <li key={b.id} className="border-t border-line first:border-0"><button type="button" onClick={() => setPicked(b.id)} className="flex min-h-15 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-sunken">{line(b)}</button></li>)}</ul></Panel>}
    </section>
  );
}
