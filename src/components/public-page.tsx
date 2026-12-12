import type { ReactNode } from "react";
import Link from "@/components/link";
import { fmtDate } from "@/lib/format";
import { JsonLd, crumbs } from "@/lib/seo";
import { AUTHOR, PRIME_STEP } from "@/lib/site";

export const H2 = "text-2xl tracking-[-0.015em] sm:text-3xl";
export const textLink = "font-medium text-brand-strong underline underline-offset-4";

/** The frame of every public reading page: where you are, one clear heading, then the page. */
export function PublicPage({ trail, h1, intro, aside, graph = [], children }: { trail: [name: string, path: string][]; h1: string; intro?: string[]; aside?: ReactNode; graph?: object[]; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 pb-20 sm:px-8 sm:pt-10 sm:pb-28">
      <nav aria-label="Where you are"><ol className="flex flex-wrap gap-x-2 text-muted">{trail.map(([name, path], i) => (
        <li key={path} className="flex gap-x-2">{i > 0 && <span aria-hidden>/</span>}{i < trail.length - 1 ? <Link href={path} className="hover:text-ink">{name}</Link> : <span aria-current="page">{name}</span>}</li>
      ))}</ol></nav>
      <header className="mt-6 grid gap-x-16 gap-y-6 sm:mt-10 lg:grid-cols-[1fr_20rem] lg:items-end">
        <div>
          <h1 className="max-w-[20ch] text-4xl leading-[1.06] tracking-[-0.025em] sm:text-6xl">{h1}</h1>
          {intro?.map((p) => <p key={p} className="mt-5 max-w-[60ch] text-lg text-muted">{p}</p>)}
        </div>
        {aside}
      </header>
      {children}
      <JsonLd graph={[crumbs(trail), ...graph]} />
    </div>
  );
}

/** Who stands behind the page, and when it was last looked at. */
export const Byline = ({ updated, note }: { updated: string; note: string }) => (
  <p className="text-muted">Maintained by <a className={textLink} href={AUTHOR.url} target="_blank" rel="author noopener">{AUTHOR.name}</a>, teacher at <a className={textLink} href={PRIME_STEP} target="_blank" rel="noopener">The Prime Step</a>, Indore. {note} Updated <time dateTime={updated}>{fmtDate(updated)}</time>.</p>
);

export const Questions = ({ items }: { items: [string, string][] }) => (
  <section className="mt-16 sm:mt-24"><h2 className={H2}>Questions students ask</h2>
    <dl className="mt-8 grid gap-x-16 gap-y-8 lg:grid-cols-2">{items.map(([q, a]) => <div key={q}><dt className="text-lg font-semibold">{q}</dt><dd className="mt-2 max-w-[60ch] text-muted">{a}</dd></div>)}</dl>
  </section>
);

export interface Next { href: string; title: string; about: string }
export const ReadNext = ({ items, title = "Where to go next" }: { items: Next[]; title?: string }) => (
  <section className="mt-16 sm:mt-24"><h2 className={H2}>{title}</h2>
    <ul className="mt-6 border-b border-line">{items.map((n) => (
      <li key={n.href} className="border-t border-line"><Link href={n.href} className="group grid gap-x-10 gap-y-1 py-5 sm:grid-cols-[18rem_1fr] sm:items-baseline"><span className="text-lg font-semibold group-hover:text-brand-strong">{n.title}</span><span className="text-muted">{n.about}</span></Link></li>
    ))}</ul>
  </section>
);
