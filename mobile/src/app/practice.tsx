import type { Practice } from "@api";
import { useState } from "react";
import { View } from "react-native";
import { Check, Lock } from "@/components/icons";
import { Open } from "@/components/lock";
import { Button, Card, Empty, List, Meter, Muted, Page, Ready, Ring, Row, Section, Segments, T, ui } from "@/components/ui";
import { useView } from "@/lib/api";
import { go } from "@/lib/go";
import { useColors } from "@/lib/theme";

/** The workbook, stage by stage. A question opens on the website, where the code runs and is marked. */
function Workbook() {
  const [stage, setStage] = useState(""), view = useView<Practice>(`practice${stage ? `?stage=${stage}` : ""}`), first = useView<Practice>("practice", 0, 60_000), c = useColors();
  // While another stage loads, the stages and progress stay where they are.
  const data = view.data ?? first.data;
  return <Page view={view}><Ready view={{ ...view, data }}>{(p) => p.closed ? <Empty title="Practice is closed during your exam">It opens again as soon as you submit.</Empty> : <>
    <Card style={{ gap: 18 }}>
      <View style={[ui.row, { gap: 18 }]}><Ring size={92} value={(p.solved / p.total) * 100} label={`${p.solved}`} /><View style={{ flex: 1 }}><T size="h2">{p.solved} of {p.total} solved</T><Muted>{p.week ? `${p.week} this week` : "None yet this week"}</Muted></View></View>
      {p.next ? <View style={{ gap: 12, borderTopWidth: 1, borderColor: c.line, paddingTop: 16 }}><View><Muted size="small">{p.next.half ? "Pick up where you left off" : p.solved ? "Next for you" : "Start here"}</Muted><T size="h3">{p.next.title}</T><Muted size="small">{p.next.where}</Muted></View><Button onPress={() => go(p.next!.href)}>{p.next.half ? "Continue" : "Solve it"}</Button></View> : <T>You solved all of them. Try them again in another language.</T>}
    </Card>
    <View style={{ gap: 14 }}><Segments label="Stage" items={p.stages.map((s) => [String(s.n), `${s.n + 1}. ${s.name}`] as const)} value={String(stage || p.shown)} onChange={setStage} /><Muted>{p.goal}</Muted></View>
    {p.levels.map((l) => <Section key={l.name} title={l.name} action={<Muted size="small">{l.done} of {l.problems.length}</Muted>}>{l.open ? <View style={{ gap: 12 }}><Muted>{l.tip}</Muted><Meter value={(l.done / l.problems.length) * 100} /><List>{l.problems.map((q, i) => <Row key={q.id} lead={q.solved ? <Check size={26} filled color={c.brand} /> : <View style={{ width: 26, height: 26, borderRadius: 26, borderWidth: 1.5, borderColor: q.tried ? c.gold : c.lineStrong, alignItems: "center", justifyContent: "center" }}><T size="small" color={c.muted} allowFontScaling={false}>{i + 1}</T></View>} title={q.title} sub={q.solved ? undefined : q.tried ? "Tried" : undefined} onPress={() => go(q.href)} />)}</List></View> : <Card style={[ui.row, { gap: 12 }]}><Lock size={20} color={c.muted} /><Muted style={{ flex: 1 }}>{l.need}</Muted></Card>}</Section>)}
  </>}</Ready></Page>;
}
export default function PracticeScreen() { return <Open tool="Practice"><Workbook /></Open>; }
