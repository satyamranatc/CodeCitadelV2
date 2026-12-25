import type { Whole } from "@api";
import { View } from "react-native";
import { go } from "@/lib/go";
import { useColors } from "@/lib/theme";
import { Card, Cover, Link, Meter, Muted, Press, Section, T, ui } from "./ui";

/** Everything a student does, joined into one score, at the top of the report card. */
export function WholeReport({ w }: { w: Whole }) {
  const c = useColors(), shades = [c.line, c.brandPale, c.brandMid, c.brand], active = w.weeks.flat().filter(Boolean).length;
  return <>
    <Cover id="brand" style={{ borderRadius: 22, padding: 22, gap: 18 }}>
      <View accessible accessibilityLabel={w.overall === null ? undefined : `Overall score ${w.overall} of 100, ${w.grade}`}>{w.overall === null ? <T color="#fff">Your overall score appears after your first class or question.</T> : <><T weight="bold" color="#fff" maxFontSizeMultiplier={1.2} style={{ fontSize: 52, lineHeight: 64 }}>{w.overall}<T size="h2" color="#fff">/100</T></T><T size="h3" color="#fff">{w.grade}</T></>}</View>
      <View style={[ui.row, { borderTopWidth: 1, borderColor: "rgba(255,255,255,0.3)", paddingTop: 16 }]}>{([["Days in a row", w.streak], ["Active days", `${w.active}/30`], ["Solved", w.solved]] as const).map(([k, v]) => <View key={k} style={{ flex: 1 }}><T size="h3" color="#fff">{v}</T><T size="small" color="#fff">{k}</T></View>)}</View>
    </Cover>
    {w.branches && w.branches.length > 0 && <Section title="Questions solved"><Card style={{ gap: 12 }}>{w.branches.map((b) => <View key={b.name} style={[ui.row, { justifyContent: "space-between", gap: 12 }]}><T weight="medium" style={{ flexShrink: 1 }}>{b.name}</T><Muted>{`${b.n} solved, ${b.points} points`}</Muted></View>)}<Muted size="small">{`${w.points} points in all, with study time, classes and community. The leaderboard uses the same count.`}</Muted></Card></Section>}
    <Section title="The whole picture"><View style={[ui.wrap, { gap: 10 }]}>{w.parts.map((p) => <Press key={p.key} label={`${p.name}: ${p.value === null ? "no score yet" : `${p.value} percent`}, ${p.detail}`} onPress={() => go(p.href)} style={{ flexGrow: 1, flexBasis: "46%" }}><Card style={{ flex: 1, gap: 4, padding: 16 }}><T weight="medium">{p.name}</T><T size="h2" color={p.value === null ? c.muted : c.ink}>{p.value === null ? "–" : `${p.value}%`}</T><Muted size="small" style={{ flexGrow: 1, marginBottom: 6 }}>{p.detail}</Muted><Meter value={p.value ?? 0} /><Muted size="small">{p.value === null ? "Not counted yet" : `Counts ${p.counts}%`}</Muted></Card></Press>)}</View></Section>
    {w.next.length > 0 && <Section title="What would help most"><View style={{ gap: 10 }}>{w.next.map((n) => <Card key={n.title} style={{ gap: 4, backgroundColor: c.brandSoft, borderColor: c.brandSoft, alignItems: "flex-start" }}><T weight="semi">{n.title}</T><T>{n.text}</T><Link onPress={() => go(n.href)}>{n.cta}</Link></Card>)}</View></Section>}
    <Section title="Every day counts"><Card style={{ gap: 18 }}>
      <View accessible accessibilityLabel={`Active on ${active} of the last ${w.weeks.length * 7} days`} style={{ flexDirection: "row", gap: 3 }}>{w.weeks.map((week, i) => <View key={i} style={{ flex: 1, gap: 3 }}>{week.map((d, j) => <View key={j} style={{ aspectRatio: 1, borderRadius: 3, backgroundColor: d === null ? undefined : shades[d] }} />)}</View>)}</View>
      <View style={{ gap: 12 }}>{w.month.map((m) => <View key={m.name} style={[ui.row, { justifyContent: "space-between", gap: 12 }]}><Muted>{m.name}</Muted><T weight="semi">{m.text}</T></View>)}</View><Muted size="small">Totals are for the last 30 days.</Muted>
    </Card></Section>
  </>;
}
