import { ArrowRight } from "./icons";
import Link from "./link";
import { Avatar } from "./ui";

/** The way in to Battle: you on one side, an empty place on the other. */
export function BattleDoor({ name, photo }: { name: string; photo?: string | undefined }) {
  return (
    <Link href="/problems/battle" className="group relative flex min-h-44 flex-col justify-between overflow-hidden rounded-2xl bg-[#4338ca] p-5 text-white">
      <span aria-hidden className="absolute inset-y-0 right-0 w-1/2 bg-[#f59e0b] transition-transform duration-500 ease-out [clip-path:polygon(28%_0,100%_0,100%_100%,0_100%)] group-hover:-translate-x-2" />
      <span aria-hidden className="relative flex items-center justify-between px-3"><Avatar name={name} photo={photo} className="size-16 text-xl ring-4 ring-white/25 transition-transform duration-500 ease-out group-hover:translate-x-1.5" /><span className="grid size-9 place-items-center rounded-full bg-white text-sm font-semibold text-[#0f172a]">vs</span><span className="grid size-16 place-items-center rounded-full border-3 border-dashed border-[#1c1300]/50 text-2xl font-semibold text-[#1c1300]/70 transition-transform duration-500 ease-out group-hover:-translate-x-1.5">?</span></span>
      <span className="relative mt-4 flex items-center gap-2 text-xl font-semibold">Battle<ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-1" /></span>
      <span className="relative max-w-[17ch] text-sm text-white/85">Questions, web design or data. One clock, two of you.</span>
    </Link>
  );
}
