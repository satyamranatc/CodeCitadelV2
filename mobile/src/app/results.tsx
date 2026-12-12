import type { ResultRow } from "@api";
import { router } from "expo-router";
import { View } from "react-native";
import { Badge, Card, Empty, List, Muted, Page, Ready, Ring, Row, Section, T, ui } from "@/components/ui";
import { useView } from "@/lib/api";
import { date, plural } from "@/lib/format";
import { useColors } from "@/lib/theme";

export default function Results() {
  const view = useView<ResultRow[]>("results"), c = useColors();
  return <Page view={view}><Ready view={view}>{(list) => {
    if (!list.length) return <Empty title="No results yet">Your marks appear here after your first exam.</Empty>;
    const marked = list.filter((r) => !r.pending), avg = marked.length ? marked.reduce((n, r) => n + r.percentage, 0) / marked.length : 0, trend = marked.slice(0, 8).reverse();
    return <>
      <Card style={{ gap: 20 }}><View style={[ui.row, { gap: 20 }]}><Ring size={96} value={avg} /><View style={{ flex: 1 }}><T size="h3">Average score</T><Muted>From {plural(marked.length, "marked exam")}</Muted></View></View>
        {trend.length > 1 && <View accessible accessibilityLabel={`Oldest to newest: ${trend.map((r) => `${r.percentage}%`).join(", ")}`} style={{ gap: 8 }}><View style={[ui.row, { height: 110, gap: 8, alignItems: "flex-end", borderBottomWidth: 1, borderColor: c.line }]}>{trend.map((r) => <View key={r.id} style={{ flex: 1, alignItems: "center", gap: 4 }}><T size="small" weight="medium" maxFontSizeMultiplier={1}>{r.percentage}</T><View style={{ width: "100%", maxWidth: 44, height: Math.max(3, r.percentage * 0.82), borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: c.brand }} /></View>)}</View><Muted size="small">Percent in each exam, oldest to newest</Muted></View>}</Card>
      <Section title="All results"><List>{list.map((r) => <Row key={r.id} title={r.title} sub={[r.subject, r.at && date(r.at), r.attemptNo > 1 && `attempt ${r.attemptNo}`].filter(Boolean).join(", ")} end={r.pending ? <Badge tone="warn">Being marked</Badge> : <View style={{ alignItems: "flex-end" }}><T weight="semi">{r.percentage}%</T><Muted size="small">{r.score}/{r.total}</Muted></View>} onPress={r.open ? () => router.push(`/attempts/${r.id}`) : undefined} />)}</List></Section>
    </>;
  }}</Ready></Page>;
}
