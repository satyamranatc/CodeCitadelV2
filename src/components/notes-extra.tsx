import type { ReactNode } from "react";
import type { FileCard, FilmData } from "@/lib/notes-types";
import { Download, Grid } from "./icons";
import { SheetPlayer } from "./sheet-player";
import { buttonClass } from "./ui";

/** A short film without sound. Its sentences are in the picture, and below it stand the same steps in words. */
function Film({ src, poster, w, h, seconds, steps }: FilmData) {
  return <div>
    <video src={src} poster={poster} width={w} height={h} controls preload="none" playsInline aria-label={`A film of ${seconds} seconds without sound. Its steps stand below it in words.`} className="block h-auto w-full rounded-2xl border border-line bg-white" />
    <details className="group px-2 pt-1"><summary className="flex min-h-11 list-none items-center gap-2 text-base font-medium text-brand-strong [&::-webkit-details-marker]:hidden"><span aria-hidden className="text-xl leading-none transition-transform group-open:rotate-45">+</span>The same {steps.length} steps in words</summary><ol className="num list-decimal space-y-1.5 pb-3 pl-7 text-base marker:font-medium marker:text-brand-strong">{steps.map((s) => <li key={s} className="pl-1">{s}</li>)}</ol></details>
  </div>;
}
export const EXTRA_ART = { show: SheetPlayer, film: Film } as unknown as Record<string, (p: object) => ReactNode>;

const size = (n: number) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(1)} MB`);
/** Something to take home: what is in it, and one button. */
export function FileToTake({ href, name, bytes, about, holds }: FileCard) {
  return <aside aria-label={`Download ${name}`} className="flex max-w-[48rem] flex-col gap-5 rounded-3xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
    <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#e3f1e8] text-[#217346] dark:bg-[#0a2c20] dark:text-[#6ee7b7]"><Grid className="size-7" /></span>
    <div className="min-w-0 flex-1"><p className="text-xl font-semibold text-balance">{name}</p><p className="mt-1 text-base text-muted">{about}</p>{holds.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5">{holds.map((x) => <li key={x} className="rounded-md bg-sunken px-2 py-0.5 text-sm font-medium text-muted">{x}</li>)}</ul>}</div>
    <a href={href} download className={buttonClass("primary", "md", "shrink-0")}><Download aria-hidden />Download<span className="num font-normal opacity-80">{size(bytes)}</span></a>
  </aside>;
}
