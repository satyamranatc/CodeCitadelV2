import type { Labs as LabsView } from "@api";
import { useState } from "react";
import { View } from "react-native";
import { Button, Card, Empty, List, Muted, Page, Press, Ready, Row, Section, T, ui } from "@/components/ui";
import { Open } from "@/components/lock";
import { useView } from "@/lib/api";
import { ago, dateTime, plural } from "@/lib/format";
import { go } from "@/lib/go";
import { blend, useColors } from "@/lib/theme";

function Mark({ short, tint }: { short: string; tint: string }) {
  const c = useColors();
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 46, height: 46, borderRadius: 13, backgroundColor: blend(tint, c.surface, 0.16), alignItems: "center", justifyContent: "center" }}><T weight="bold" color={blend(tint, c.ink, 0.65)} allowFontScaling={false}>{short}</T></View>;
}
/** What to practise. The code is written and run on the website, which opens inside the app. */
function Labs() {
  const view = useView<LabsView>("labs"), [all, setAll] = useState(false), c = useColors();
  return <Page view={view}><Ready view={view}>{(l) => l.closed ? <Empty title="Labs is closed during your exam">It opens again as soon as you submit.</Empty> : <>
    <Card style={{ flexDirection: "row", gap: 12 }}>{([["Today", l.today], ["This week", l.week], ["Days in a row", l.streak]] as const).map(([k, v]) => <View key={k} style={{ flex: 1 }}><T size="h2">{v}</T><Muted size="small">{k}</Muted></View>)}</Card>
    {l.problems.length > 0 && <Section title="Problems to solve"><List>{l.problems.map((p) => <Row key={p.id} lead={<Mark {...p} />} title={p.title} sub={[p.where, p.due && `due ${dateTime(p.due)}`].filter(Boolean).join(", ")} end={p.points ? <Muted size="small">{plural(p.points, "point")}</Muted> : null} onPress={() => go(p.href)} />)}</List></Section>}
    {l.tasks.length > 0 && <Section title="Practise what you learnt in class"><View style={{ gap: 12 }}>{l.tasks.map((t) => <Card key={t.id} style={{ gap: 6 }}><Muted size="small">{t.where}</Muted><T weight="semi">{t.title}</T><T>{t.text}</T><Button small kind="secondary" onPress={() => go(t.href)} style={{ alignSelf: "flex-start", marginTop: 6 }}>{`Try it in ${t.lang}`}</Button></Card>)}</View></Section>}
    <Section title="Start something new"><View style={[ui.wrap, { gap: 10 }]}>{(all ? l.langs : l.langs.slice(0, 6)).map((x) => <Press key={x.href} label={`New ${x.lang} program`} onPress={() => go(x.href)} style={{ flexGrow: 1, flexBasis: "46%" }}><Card pad={false} style={[ui.row, { gap: 12, padding: 12 }]}><Mark {...x} /><T weight="semi" style={{ flex: 1 }}>{x.lang}</T></Card></Press>)}</View>{!all && l.langs.length > 6 && <Button kind="quiet" onPress={() => setAll(true)}>{`${l.langs.length - 6} more languages`}</Button>}</Section>
    {l.work.length > 0 && <Section title="Your programs"><List>{l.work.map((w) => <Row key={w.id} lead={<Mark {...w} />} title={w.title} sub={w.lang} end={<T size="small" color={c.muted}>{ago(w.at)}</T>} onPress={() => go(w.href)} />)}</List></Section>}
  </>}</Ready></Page>;
}
export default function LabsScreen() { return <Open tool="Labs"><Labs /></Open>; }
