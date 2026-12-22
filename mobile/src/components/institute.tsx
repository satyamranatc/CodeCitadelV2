import type { Institute } from "@api";
import { View } from "react-native";
import { useView } from "@/lib/api";
import { plural } from "@/lib/format";
import { openWeb } from "@/lib/go";
import { useColors } from "@/lib/theme";
import { Avatar, Button, Card, Empty, List, Meter, Muted, Press, Ready, Ring, Row, Section, T, ui } from "./ui";

const said = (v: number | null) => (v === null ? "None yet" : `${v}%`);
/** What management opens the app to: how the institute is doing, teacher by teacher. The details open on the website. */
export function InstituteHome() {
  const c = useColors(), view = useView<Institute>("institute", 120_000);
  return <Ready view={view}>{(d) => <>
    <Card style={{ flexDirection: "row", justifyContent: "space-around", gap: 8 }}>{([["Come to class", d.came], ["Practise", d.practise], ["Score in exams", d.score]] as const).map(([k, v]) => <View key={k} accessible accessibilityLabel={`${k}: ${said(v)}`} style={{ flex: 1, alignItems: "center", gap: 8 }}><Ring size={72} value={v ?? 0} label={v === null ? "0%" : `${v}%`} /><Muted size="small" center>{k}</Muted></View>)}</Card>
    <Button onPress={() => void openWeb("/share")}>Share with students</Button>
    <Section title="Needs a look">{d.todo.length ? <List>{d.todo.map((x) => <Row key={x.title} lead={<View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: x.bad ? c.dangerSoft : c.warnSoft, alignItems: "center", justifyContent: "center" }}><T weight="semi" color={x.bad ? c.danger : c.warn}>{x.count}</T></View>} title={x.title} sub={x.sub} onPress={() => void openWeb(x.href)} />)}</List> : <Empty title="All calm today">Nothing is waiting for you.</Empty>}</Section>
    <Section title="Teachers">{d.teachers.length ? <View style={{ gap: 12 }}>{d.teachers.map((t) => <Press key={t.id} label={`${t.name}. Come to class ${said(t.came)}, practise ${said(t.practise)}, score ${said(t.score)}`} onPress={() => void openWeb(`/dashboard?view=teachers&teacher=${t.id}`)}><Card style={{ gap: 14 }}>
      <View style={[ui.row, { gap: 12 }]}><Avatar name={t.name} photo={t.photo} /><View style={{ flex: 1 }}><T weight="semi">{t.name}</T><Muted size="small">{plural(t.classes, "class", "classes")}, {plural(t.students, "student")}</Muted></View></View>
      {([["Come to class", t.came], ["Practise", t.practise], ["Score in exams", t.score]] as const).map(([k, v]) => <View key={k} style={{ gap: 6 }}><View style={[ui.row, { justifyContent: "space-between" }]}><T size="small">{k}</T><T size="small" weight="semi">{said(v)}</T></View><Meter value={v ?? 0} /></View>)}
    </Card></Press>)}</View> : <Empty title="No teachers yet">Teachers show up here once they are let in.</Empty>}</Section>
  </>}</Ready>;
}
