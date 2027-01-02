"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { extOf, fileUrl, fmtSize, type PostFile, type PostLink } from "@/lib/post-files";
import { Still } from "./client";
import { ArrowDown, BookOpen, ChevronLeft, ChevronRight, ExternalLink, Link2, Play, X } from "./icons";
import { cx } from "./ui";

const card = "flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-brand/50 hover:bg-brand-soft/40";
export const PdfMark = ({ className = "size-11" }: { className?: string }) => <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-xl bg-danger-soft text-danger", className)}><BookOpen className="size-5" /></span>;

/** A file that is saved, not opened. It shows what kind it is. */
export const DocMark = ({ name, className = "size-11" }: { name: string; className?: string }) => <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-xl bg-brand-soft text-xs font-semibold text-brand-strong", className)}>{name}</span>;

/** One photo large, with the way to the others beside it. `at` is which one is open, or null. */
export function PhotoViewer({ photos, at, onAt }: { photos: { src: string; name: string; /** Where it is saved from. */ save?: string }[]; at: number | null; onAt: (at: number | null) => void }) {
  const open = at === null ? null : photos[at] ?? null, go = (by: number) => { if (at !== null) onAt((at + by + photos.length) % photos.length); };
  return (
    <Dialog.Root open={open !== null} onOpenChange={(o) => { if (!o) onAt(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="veil fixed inset-0 z-50 bg-black/85" />
        <Dialog.Content aria-describedby={undefined} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }} className="veil fixed inset-0 z-50 flex flex-col p-3 outline-none sm:p-6"><Still open={open !== null}>
          <div className="flex items-center justify-between gap-4 text-white"><Dialog.Title className="min-w-0 truncate text-base! font-medium!">{open?.name}{photos.length > 1 && <span className="ml-2 text-white/70">{(at ?? 0) + 1} of {photos.length}</span>}</Dialog.Title><div className="flex shrink-0 gap-2">{open?.save && <a href={open.save} download aria-label="Download this photo" className="grid size-11 place-items-center rounded-full bg-white/15 hover:bg-white/25"><ArrowDown aria-hidden className="size-5" /></a>}<Dialog.Close aria-label="Close" className="grid size-11 place-items-center rounded-full bg-white/15 hover:bg-white/25"><X className="size-5" /></Dialog.Close></div></div>
          {/* A click beside the photo closes it, like everywhere else. */}
          <div className="flex min-h-0 flex-1 items-center justify-center py-3" onClick={(e) => { if (e.target === e.currentTarget) onAt(null); }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- only people who are signed in may see it, so it can't go through the image optimizer */}
            {open && <img src={open.src} alt={open.name} className="max-h-full max-w-full rounded-xl object-contain" />}
          </div>
          {photos.length > 1 && <div className="flex justify-center gap-3 text-white">{([[-1, "Previous photo", ChevronLeft], [1, "Next photo", ChevronRight]] as const).map(([by, label, Icon]) => <button key={label} type="button" aria-label={label} onClick={() => go(by)} className="grid size-12 place-items-center rounded-full bg-white/15 hover:bg-white/25"><Icon className="size-5" /></button>)}</div>}
        </Still></Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The photos and files of one announcement. A photo opens large, with the others beside it. */
export function PostFiles({ classId, files }: { classId: string; files: PostFile[] }) {
  const photos = files.filter((f) => f.kind === "photo"), rest = files.filter((f) => f.kind !== "photo"), [at, setAt] = useState<number | null>(null), one = photos.length === 1;
  return (
    <div className="mt-4 space-y-3">
      {photos.length > 0 && <ul className={cx("grid gap-2", one ? "max-w-xl" : photos.length === 2 || photos.length === 4 ? "max-w-xl grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>{photos.map((p, i) => (
        <li key={p.id}><button type="button" onClick={() => setAt(i)} aria-label={`Open ${p.title ?? p.name}`} className="block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-sunken">
          {/* eslint-disable-next-line @next/next/no-img-element -- only this class may see it, so it can't go through the image optimizer */}
          <img src={fileUrl(classId, p.id)} alt={p.title ?? p.name} width={p.width} height={p.height} loading="lazy" decoding="async" className={cx("w-full transition-transform duration-300 hover:scale-[1.02]", one ? "max-h-112 object-contain" : "aspect-[4/3] object-cover")} />
        </button></li>
      ))}</ul>}
      {rest.length > 0 && <ul className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]">{rest.map((f) => { const pdf = f.kind === "pdf", url = fileUrl(classId, f.id), name = f.title ?? f.name; return (
        <li key={f.id} className="flex min-w-0 items-stretch gap-1">
          <a href={pdf ? url : `${url}?save`} {...(pdf ? { target: "_blank", rel: "noopener" } : { download: true })} className={cx(card, "flex-1")}>{pdf ? <PdfMark /> : <DocMark name={extOf(f.name)} />}<span className="min-w-0 flex-1"><span className="block truncate font-medium">{name}</span><span className="block text-sm text-muted">{pdf ? "PDF" : extOf(f.name)}, {fmtSize(f.bytes)}</span></span>{pdf ? <ExternalLink aria-hidden className="size-4.5 shrink-0 text-muted" /> : <ArrowDown aria-hidden className="size-4.5 shrink-0 text-muted" />}</a>
          {pdf && <a href={`${url}?save`} download aria-label={`Download ${name}`} className="grid w-11 shrink-0 place-items-center rounded-2xl text-muted transition-colors hover:bg-brand-soft/40 hover:text-brand-strong"><ArrowDown aria-hidden className="size-4.5" /></a>}
        </li>
      ); })}</ul>}
      <PhotoViewer photos={photos.map((p) => ({ src: fileUrl(classId, p.id), name: p.title ?? p.name, save: `${fileUrl(classId, p.id)}?save` }))} at={at} onAt={setAt} />
    </div>
  );
}

/** A card for each link, so nobody has to find it in the text. YouTube shows its picture. */
export const PostLinks = ({ links }: { links: PostLink[] }) => links.length > 0 && (
  <ul className="mt-4 grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]">{links.map((l) => (
    <li key={l.url} className="min-w-0"><a href={l.url} target="_blank" rel="noopener noreferrer nofollow ugc" className={cx(card, l.video && "p-2")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- YouTube already serves it small */}
      {l.video ? <span className="relative block w-28 shrink-0 overflow-hidden rounded-xl bg-sunken"><img src={`https://i.ytimg.com/vi/${l.video}/mqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" /><span className="absolute inset-0 grid place-items-center"><Play aria-hidden className="size-8 text-white drop-shadow" /></span></span> : <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Link2 className="size-5" /></span>}
      <span className="min-w-0 flex-1"><span className="block truncate font-medium">{l.title ?? (l.video ? "Watch on YouTube" : l.site)}</span><span className="block truncate text-sm text-muted">{l.title || l.video ? l.site : l.path || "Open the page"}</span></span>
    </a></li>
  ))}</ul>
);
