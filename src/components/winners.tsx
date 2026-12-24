import { plural } from "@/lib/format";
import type { Winner } from "@/server/leaderboard";
import { colorOf } from "./cover";
import Link from "./link";
import { Avatar, cx, Panel } from "./ui";

/** Everyone's little sign, by place. The first three get what a podium gives. */
const SIGN = ["👑", "🥈", "🥉", "🚀", "🔥", "⚡", "🌟", "🎯", "💡", "🌱"];
const first = (name: string) => name.split(" ")[0]!;
/** A face in its owner's own colour, the same one their posts have. */
function Face({ w, me, className, sign }: { w: Winner; me: boolean; className: string; sign: string }) {
  const tint = colorOf(w.id);
  return <span className="relative inline-block rounded-full p-[3px] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105" style={{ background: `linear-gradient(140deg, ${tint}, color-mix(in oklab, ${tint} 35%, #fcd34d))` }}><span className="block rounded-full border-2 border-surface"><Avatar name={w.name} photo={w.photo} className={className} /></span><span aria-hidden className="absolute -right-1.5 -bottom-1 grid size-6 place-items-center rounded-full border border-line bg-surface text-sm leading-none shadow-xs">{sign}</span>{me && <span className="sr-only"> (you)</span>}</span>;
}
const where = (w: Winner, me: string) => (w.id === me ? "/results" : `/community/people/${w.id}`);

/** The ten best of the month in a corner of the community: three on small steps, the rest as a row of faces. */
export function Winners({ list, month, me }: { list: Winner[]; month: boolean; me: string }) {
  if (list.length < 3) return null;
  const top = [list[1]!, list[0]!, list[2]!], rest = list.slice(3), mine = list.find((w) => w.id === me);
  return (
    <Panel className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 px-5 pt-5"><h2 className="text-base!">Top {list.length}{month ? " this month" : ""}</h2><Link href={`/leaderboard${month ? "?period=month" : ""}`} className="tap text-sm font-medium text-brand-strong hover:underline">See all</Link></div>
      <ol className="mt-4 flex items-end gap-1.5 px-4">{top.map((w) => { const n = list.indexOf(w), tint = colorOf(w.id); return (
        <li key={w.id} className="min-w-0 flex-1"><Link href={where(w, me)} title={`${w.name}, ${plural(w.points, "point")}`} className="group block text-center">
          <Face w={w} me={w.id === me} className={n ? "size-11 text-sm" : "size-14 text-lg"} sign={SIGN[n]!} />
          <span className="mt-1.5 block truncate text-sm font-semibold">{w.id === me ? "You" : first(w.name)}</span>
          <span className={cx("grow-y num mt-1 block rounded-t-xl pt-1.5 text-sm font-semibold", ["h-16", "h-11", "h-8"][n])} style={{ background: `color-mix(in oklab, ${tint} 16%, var(--surface))`, color: `color-mix(in oklab, ${tint} 65%, var(--ink))`, animationDelay: `${n * 120}ms` }}>{w.points}</span>
        </Link></li>
      ); })}</ol>
      {rest.length > 0 && <ol start={4} className="grid grid-cols-4 gap-x-1 gap-y-3 border-t border-line bg-sunken/40 px-3 py-4">{rest.map((w, i) => <li key={w.id} className="min-w-0"><Link href={where(w, me)} title={`${w.name}, place ${w.rank}, ${plural(w.points, "point")}`} className="group block text-center"><Face w={w} me={w.id === me} className="size-9 text-xs" sign={SIGN[i + 3]!} /><span className="mt-1 block truncate text-xs text-muted">{w.id === me ? "You" : first(w.name)}</span></Link></li>)}</ol>}
      {mine && <p className="border-t border-line px-5 py-3 text-center text-sm font-medium text-brand-strong">You’re in it, at place {mine.rank}. Keep going!</p>}
    </Panel>
  );
}
/** The same ten on a phone: one line of faces above the posts. */
export const WinnerRow = ({ list, month, me }: { list: Winner[]; month: boolean; me: string }) => list.length >= 3 && (
  <section aria-label={month ? "Top this month" : "Top students"} className="-mx-4 mb-5 border-y border-line bg-surface py-3 lg:hidden">
    <div className="mb-2 flex items-baseline justify-between px-4"><h2 className="text-sm! font-semibold!">Top {list.length}{month ? " this month" : ""}</h2><Link href={`/leaderboard${month ? "?period=month" : ""}`} className="tap text-sm font-medium text-brand-strong">See all</Link></div>
    <ol className="flex gap-3 overflow-x-auto px-4 pt-1 pb-1 [scrollbar-width:none]">{list.map((w, i) => <li key={w.id} className="w-15 shrink-0"><Link href={where(w, me)} className="group block text-center"><Face w={w} me={w.id === me} className="size-11 text-sm" sign={SIGN[i]!} /><span className="mt-1.5 block truncate text-xs font-medium">{w.id === me ? "You" : first(w.name)}</span></Link></li>)}</ol>
  </section>
);
