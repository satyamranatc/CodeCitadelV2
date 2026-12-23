"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { fileUrl, fmtSize, type PostFile, type PostLink } from "@/lib/post-files";
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, Link2, Play, X } from "./icons";
import { cx } from "./ui";

const card = "flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-brand/50 hover:bg-brand-soft/40";
export const PdfMark = ({ className = "size-11" }: { className?: string }) => <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-xl bg-danger-soft text-danger", className)}><BookOpen className="size-5" /></span>;

/** The photos and PDFs of one announcement. A photo opens large, with the others beside it. */
export function PostFiles({ classId, files }: { classId: string; files: PostFile[] }) {
  const photos = files.filter((f) => f.kind === "photo"), pdfs = files.filter((f) => f.kind === "pdf"), [at, setAt] = useState<number | null>(null), one = photos.length === 1, open = at === null ? null : photos[at]!;
  const go = (by: number) => setAt((n) => (n === null ? n : (n + by + photos.length) % photos.length));
  return (
    <div className="mt-4 space-y-3">
      {photos.length > 0 && <ul className={cx("grid gap-2", one ? "max-w-xl" : photos.length === 2 || photos.length === 4 ? "max-w-xl grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>{photos.map((p, i) => (
        <li key={p.id}><button type="button" onClick={() => setAt(i)} aria-label={`Open ${p.name}`} className="block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-sunken">
          {/* eslint-disable-next-line @next/next/no-img-element -- only this class may see it, so it can't go through the image optimizer */}
          <img src={fileUrl(classId, p.id)} alt={p.name} width={p.width} height={p.height} loading="lazy" decoding="async" className={cx("w-full transition-transform duration-300 hover:scale-[1.02]", one ? "max-h-112 object-contain" : "aspect-[4/3] object-cover")} />
        </button></li>
      ))}</ul>}
      {pdfs.length > 0 && <ul className="grid gap-2 sm:grid-cols-2">{pdfs.map((f) => (
        <li key={f.id} className="min-w-0"><a href={fileUrl(classId, f.id)} target="_blank" rel="noopener" className={card}><PdfMark /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{f.name}</span><span className="block text-sm text-muted">PDF, {fmtSize(f.bytes)}</span></span><ExternalLink aria-hidden className="size-4.5 shrink-0 text-muted" /></a></li>
      ))}</ul>}
      <Dialog.Root open={open !== null} onOpenChange={(o) => { if (!o) setAt(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/85" />
          <Dialog.Content aria-describedby={undefined} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }} className="fixed inset-0 z-50 flex flex-col p-3 outline-none sm:p-6">
            <div className="flex items-center justify-between gap-4 text-white"><Dialog.Title className="min-w-0 truncate text-base! font-medium!">{open?.name}{photos.length > 1 && <span className="ml-2 text-white/70">{(at ?? 0) + 1} of {photos.length}</span>}</Dialog.Title><Dialog.Close aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"><X className="size-5" /></Dialog.Close></div>
            {/* A click beside the photo closes it, like everywhere else. */}
            <div className="flex min-h-0 flex-1 items-center justify-center py-3" onClick={(e) => { if (e.target === e.currentTarget) setAt(null); }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              {open && <img src={fileUrl(classId, open.id)} alt={open.name} className="max-h-full max-w-full rounded-xl object-contain" />}
            </div>
            {photos.length > 1 && <div className="flex justify-center gap-3 text-white">{([[-1, "Previous photo", ChevronLeft], [1, "Next photo", ChevronRight]] as const).map(([by, label, Icon]) => <button key={label} type="button" aria-label={label} onClick={() => go(by)} className="grid size-12 place-items-center rounded-full bg-white/15 hover:bg-white/25"><Icon className="size-5" /></button>)}</div>}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

/** A card for each link, so nobody has to find it in the text. YouTube shows its picture. */
export const PostLinks = ({ links }: { links: PostLink[] }) => links.length > 0 && (
  <ul className="mt-4 grid gap-2 sm:grid-cols-2">{links.map((l) => (
    <li key={l.url} className="min-w-0"><a href={l.url} target="_blank" rel="noopener noreferrer nofollow ugc" className={cx(card, l.video && "p-2")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- YouTube already serves it small */}
      {l.video ? <span className="relative block w-28 shrink-0 overflow-hidden rounded-xl bg-sunken"><img src={`https://i.ytimg.com/vi/${l.video}/mqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" /><span className="absolute inset-0 grid place-items-center"><Play aria-hidden className="size-8 text-white drop-shadow" /></span></span> : <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Link2 className="size-5" /></span>}
      <span className="min-w-0 flex-1"><span className="block truncate font-medium">{l.video ? "Watch on YouTube" : l.site}</span><span className="block truncate text-sm text-muted">{l.video ? l.site : l.path || "Open the page"}</span></span>
    </a></li>
  ))}</ul>
);
