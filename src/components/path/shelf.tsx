import { EDITORS } from "@/lib/path/shelf";
import { plural } from "@/lib/format";
import type { JourneyCard } from "@/server/path";
import { ArrowRight } from "../icons";
import Link from "../link";
import { RoadArt } from "../roadmap-art";
import { Badge, cx, Meter } from "../ui";
import { WORLD } from "./world";

const look = WORLD.vscode, card = "flex h-full flex-col overflow-hidden rounded-3xl";
/** The card of all editors, between the other worlds. */
export const ShelfCard = ({ list }: { list: JourneyCard[] }) => (
  <Link href={`/course/${EDITORS.id}`} className={cx("group transition-shadow duration-300 hover:shadow-[0_24px_50px_-28px_rgb(15_23_42/0.45)]", card, look.ground)}>
    <div className="flex items-center gap-4 px-6 pt-6 lg:block lg:text-center"><RoadArt name="editor" className="size-28 shrink-0 transition-transform duration-500 ease-out group-hover:-translate-y-2 max-lg:order-last lg:mx-auto lg:size-52" /><div className="min-w-0 flex-1 lg:mt-3 lg:min-h-32"><h2 className="text-2xl sm:text-3xl">{EDITORS.name}</h2><p className={cx("mt-1 text-lg font-medium", look.text)}>{EDITORS.line}</p></div></div>
    <ul className="mt-5 grid flex-1 content-start gap-2 px-6">{list.map((w) => <li key={w.id} className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-surface/75 px-3 py-2"><span>{w.name}</span><span className="num text-muted">{w.started ? `${w.got} of ${w.total}` : plural(w.chapters, "chapter")}</span></li>)}{EDITORS.soon.map((s) => <li key={s.name} className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-surface/75 px-3 py-2"><span>{s.name}</span><Badge tone="warn">Coming soon</Badge></li>)}</ul>
    <div className="flex items-center justify-between gap-3 p-6"><span className="text-base">Windows and Mac</span><span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 font-semibold text-on-brand">Open<ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-1" /></span></div>
  </Link>
);
/** The page behind that card: each editor, the ready ones first. */
export const ShelfView = ({ list }: { list: JourneyCard[] }) => (
  <>
    <h1 className="text-3xl sm:text-5xl">{EDITORS.name}</h1><p className="mt-3 max-w-[60ch] text-lg text-muted">{EDITORS.about}</p>
    <ul className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
      {list.map((w) => <li key={w.id}><Link href={`/course/${w.id}`} className={cx("group transition-shadow duration-300 hover:shadow-[0_24px_50px_-28px_rgb(15_23_42/0.45)]", card, WORLD[w.id].ground)}><div className="flex flex-1 items-center gap-5 p-6 sm:gap-8 sm:p-8"><RoadArt name={w.art} className="size-24 shrink-0 transition-transform duration-500 ease-out group-hover:-translate-y-2 sm:size-40" /><div className="min-w-0"><h2 className="text-2xl sm:text-3xl">{w.name}</h2><p className={cx("mt-1 text-lg font-medium", WORLD[w.id].text)}>{w.line}</p><p className="mt-2 text-base">{w.about}</p></div></div>
        <div className="flex items-center justify-between gap-3 px-6 pb-6 sm:px-8"><span className="num">{w.started ? `${w.got} of ${w.total} stops` : `${w.names.length} levels, ${plural(w.chapters, "chapter")}`}</span><span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 font-semibold text-on-brand">{!w.next ? "Look back" : w.started ? "Go on" : "Begin"}<ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-1" /></span></div><Meter value={w.percent} label={`${w.got} of ${w.total} stops done`} /></Link></li>)}
      {EDITORS.soon.map((s) => <li key={s.name} className={cx(card, "bg-sunken")}><div className="flex flex-1 items-center gap-5 p-6 sm:gap-8 sm:p-8"><RoadArt name="snake" className="size-24 shrink-0 opacity-60 grayscale sm:size-40" /><div className="min-w-0"><h2 className="text-2xl sm:text-3xl">{s.name}</h2><p className="mt-1 text-lg font-medium">{s.line}</p><p className="mt-2 text-base text-muted">{s.about}</p></div></div><div className="flex min-h-11 items-center px-6 pb-6 sm:px-8"><Badge tone="warn">Coming soon</Badge></div></li>)}
    </ul>
  </>
);
