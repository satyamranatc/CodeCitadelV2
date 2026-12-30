import type { ReactNode } from "react";
import { colorOf } from "./cover";
import { ArrowRight, ChevronRight } from "./icons";
import Link from "./link";
import { Avatar } from "./ui";

/** Management looks at everything the same way: all teachers, then one teacher's classes, then one class. This says where you are, and leads back up. */
export const Path = ({ steps }: { steps: [name: string, href: string][] }) => (
  <nav aria-label="Where you are" className="mb-6"><ol className="flex flex-wrap items-center gap-x-1.5">{steps.map(([name, href], i) => (
    <li key={href} className="flex min-w-0 items-center gap-1.5">{i > 0 && <ChevronRight aria-hidden className="size-4 shrink-0 text-line-strong" />}{i < steps.length - 1 ? <Link href={href} className="inline-flex min-h-11 items-center font-medium text-brand-strong hover:underline">{name}</Link> : <span aria-current="page" className="min-w-0 font-semibold wrap-anywhere">{name}</span>}</li>
  ))}</ol></nav>
);

export const Cards = ({ children }: { children: ReactNode }) => <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</ul>;
/** A teacher or a class, with a few numbers. Opening it goes one step further in. */
export const PlaceCard = ({ id, href, name, photo, person, sub, foot, children }: { id: string; href: string; name: string; photo?: string; person?: boolean; sub: string; foot?: ReactNode; children?: ReactNode }) => (
  <li><Link href={href} className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:bg-sunken">
    <span className="flex items-center gap-3">{person ? <Avatar name={name} photo={photo} className="size-12 text-base" /> : <span aria-hidden className="h-11 w-1.5 shrink-0 rounded-full" style={{ background: colorOf(id) }} />}<span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold break-words">{name}</span><span className="num block text-sm text-muted">{sub}</span></span><ArrowRight aria-hidden className="size-5 shrink-0 text-brand-strong transition-transform group-hover:translate-x-1" /></span>
    {children && <div className="mt-5 space-y-3.5">{children}</div>}
    {foot && <span className="num mt-auto block pt-4 text-sm text-muted">{foot}</span>}
  </Link></li>
);
