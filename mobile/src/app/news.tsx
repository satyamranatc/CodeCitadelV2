import type { NewsPage } from "@api";
import { useState } from "react";
import { View } from "react-native";
import { Art } from "@/components/art";
import { Badge, Button, Card, Empty, Link, Muted, Page, Ready, Section, Segments, T, ui } from "@/components/ui";
import { useView } from "@/lib/api";
import { day, dayKey } from "@/lib/format";
import { openLink } from "@/lib/go";

type Story = NewsPage["list"][number];
/** The stories Aethria chose, under the day they came in. Each opens at the site that wrote it. */
export default function News() {
  const [about, setAbout] = useState(""), [page, setPage] = useState(0), view = useView<NewsPage>(`news?about=${about}&page=${page}`, 0, 300_000), all = useView<NewsPage>("news?about=&page=0", 0, 300_000).data, [now] = useState(() => Date.now());
  const pick = (k: string) => { setAbout(k); setPage(0); }, today = dayKey(now), yesterday = dayKey(now - 86_400_000);
  return <Page view={view}>
    <Muted>Aethria reads trusted sites twice a day and explains the few stories worth your time.</Muted>
    {all && <Segments label="Show news about" items={[["", "Everything"] as const, ...all.domains.map((d) => [d.id, d.name] as const)]} value={about} onChange={pick} />}
    <Ready view={view}>{(n) => {
      const days = new Map<string, Story[]>();
      for (const s of n.list) days.set(dayKey(s.at), [...(days.get(dayKey(s.at)) ?? []), s]);
      return <>
        {[...days].map(([k, list]) => <Section key={k} title={k === today ? "Today" : k === yesterday ? "Yesterday" : day(list[0]!.at)}><View style={{ gap: 12 }}>{list.map((s) => <Card key={s.url} style={{ gap: 10 }}>
          <View style={[ui.row, { gap: 12 }]}><Art name={s.art} size={44} /><View style={{ flex: 1, gap: 4, alignItems: "flex-start" }}><Muted size="small">{s.about}</Muted>{s.official ? <Badge tone="brand">From the source itself</Badge> : s.sites.length > 1 && <Badge tone="brand">{`Reported by ${s.sites.length} sites`}</Badge>}</View></View>
          <T size="h3" accessibilityRole="header">{s.title}</T><T>{s.summary}</T>{Boolean(s.why) && <Muted><T weight="medium">Why it matters: </T>{s.why}</Muted>}
          <View style={[ui.wrap, { columnGap: 18 }]}>{s.sites.map((x, i) => <Link key={x.url} onPress={() => openLink(x.url)}>{i ? x.from : `Read it on ${x.from}`}</Link>)}</View>
        </Card>)}</View></Section>)}
        {!n.list.length && <Empty title="No stories yet">Aethria looks for news every morning and evening. Come back soon.</Empty>}
        {(page > 0 || n.more) && <View style={[ui.row, { gap: 10 }]}>{page > 0 && <Button kind="secondary" style={{ flex: 1 }} onPress={() => setPage(page - 1)}>Newer</Button>}{n.more && <Button kind="secondary" style={{ flex: 1 }} onPress={() => setPage(page + 1)}>Older</Button>}</View>}
        {n.list.length > 0 && <Muted size="small">These are short AI summaries. Open the original before you rely on a detail.</Muted>}
      </>;
    }}</Ready>
  </Page>;
}
