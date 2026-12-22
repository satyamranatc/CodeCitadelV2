import type { Metadata } from "next";
import { ExternalLink } from "@/components/icons";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, Choices, Empty, LinkButton, PageHeader, Panel } from "@/components/ui";
import { dayKey, fmtDay } from "@/lib/format";
import { DOMAINS, domainOf } from "@/lib/news";
import { requirePageUser } from "@/lib/session";
import { newsFor, type NewsView } from "@/server/news";

export const metadata: Metadata = { title: "Tech news" };

export default async function News({ searchParams }: PageProps<"/news">) {
  await requirePageUser();
  const sp = await searchParams, domain = DOMAINS.find((d) => d.id === sp.about)?.id ?? null, page = Math.min(50, Math.max(0, Number(sp.page) || 0));
  const { list, more } = await newsFor(domain, page), days = [...Map.groupBy(list, (n) => dayKey(new Date(n.at)))], today = dayKey(new Date()), yesterday = dayKey(new Date(new Date().getTime() - 86_400_000));
  const at = (p: number) => `/news?${new URLSearchParams({ ...(domain && { about: domain }), ...(p && { page: String(p) }) })}`;
  return (
    <>
      <PageHeader title="Tech news" art={<RoadArt name="bubble" />} lead="Aethria reads trusted sites twice a day and explains the few stories worth your time." />
      <div className="mb-8"><Choices label="Show news about" items={[{ href: "/news", label: "Everything", on: !domain }, ...DOMAINS.map((d) => ({ href: `/news?about=${d.id}`, label: d.name, on: d.id === domain }))]} /></div>
      {list.length ? <div className="max-w-4xl space-y-9">
        {days.map(([day, rows]) => <section key={day}><h2 className="mb-4">{day === today ? "Today" : day === yesterday ? "Yesterday" : fmtDay(rows[0]!.at)}</h2><ul className="space-y-3">{rows.map((n) => <li key={n.url}><Story n={n} /></li>)}</ul></section>)}
        {(page > 0 || more) && <nav aria-label="More news" className="flex justify-between gap-3">{page > 0 ? <LinkButton variant="secondary" href={at(page - 1)}>Newer</LinkButton> : <span />}{more && <LinkButton variant="secondary" href={at(page + 1)}>Older</LinkButton>}</nav>}
        <p className="text-sm text-muted">These are short AI summaries. Open the original before you rely on a detail.</p>
      </div> : <Empty title="No stories yet">Aethria looks for news every morning and evening. Come back soon.</Empty>}
    </>
  );
}

function Story({ n }: { n: NewsView }) {
  const d = domainOf(n.domain), many = n.also.length + 1;
  return (
    <Panel className="flex gap-4 p-5 sm:gap-6 sm:p-6">
      <RoadArt name={d.art} className="size-12 shrink-0 sm:size-16" />
      <article className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">{d.name}{n.official ? <Badge tone="brand">From the source itself</Badge> : many > 1 && <Badge tone="brand">Reported by {many} sites</Badge>}</p>
        <h3 className="mt-1.5 text-lg leading-snug sm:text-xl">{n.title}</h3>
        <p className="mt-2 max-w-[68ch]">{n.summary}</p>
        {n.why && <p className="mt-2 max-w-[68ch] text-muted"><span className="font-medium text-ink">Why it matters: </span>{n.why}</p>}
        <p className="mt-3 flex flex-wrap gap-x-5 text-sm">{[{ from: n.from, url: n.url }, ...n.also].map((s, i) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand-strong hover:underline hover:underline-offset-4">{i ? s.from : `Read it on ${s.from}`}{!i && <ExternalLink aria-hidden className="size-4" />}<span className="sr-only"> (opens in a new tab)</span></a>)}</p>
      </article>
    </Panel>
  );
}
