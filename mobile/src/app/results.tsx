import type { Report } from "@api";
import { router } from "expo-router";
import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { TopicRow } from "@/components/feedback";
import { Badge, Card, DateTile, Empty, List, Meter, Muted, Page, Ready, Ring, Row, Section, Segments, T, ui } from "@/components/ui";
import { WholeReport } from "@/components/whole";
import { useView } from "@/lib/api";
import { date, day, duration, plural, time } from "@/lib/format";
import { useColors } from "@/lib/theme";

export default function ReportCard() {
  const [subject, setSubject] = useState(""), view = useView<Report>(`report${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`), c = useColors();
  return <Page view={view}><Ready view={view}>{(r) => {
    const t = r.totals;
    const none = <Empty title="No exams yet">Finish an exam or quiz. Your marks, feedback and charts will be kept here.</Empty>;
    if (!r.rows.length) return r.whole ? <><WholeReport w={r.whole} />{none}</> : none;
    return <>
      {r.whole && <><WholeReport w={r.whole} /><T size="h1" accessibilityRole="header" style={{ marginBottom: -12 }}>Exams and quizzes</T></>}
      {r.subjects.length > 1 && <Segments label="Subject" items={[["", "All subjects"], ...r.subjects.map((s) => [s, s] as const)]} value={subject} onChange={setSubject} />}
      {t.marked === 0 ? <Card><T>Your answers are still being marked. Your charts appear here after that.</T></Card> : <>
        <Card style={{ gap: 20 }}><View style={[ui.row, { gap: 20 }]}><Ring size={104} value={t.average} /><View style={{ flex: 1 }}><T size="h2">Average score</T><Muted>From {plural(t.marked, "result")}</Muted></View></View>
          <View style={[ui.row, { borderTopWidth: 1, borderColor: c.line, paddingTop: 16, gap: 12 }]}>{[["Best", `${t.best}%`], ["Passed", `${t.passed} of ${t.judged}`], ["Time", duration(t.seconds)]].map(([k, v]) => <View key={k} style={{ flex: 1 }}><T size="h3">{v}</T><Muted size="small">{k}</Muted></View>)}</View></Card>
        {r.notes.length > 0 && <Section title="What your results show"><Card style={{ gap: 12 }}>{r.notes.map((n) => <T key={n}>{n}</T>)}</Card></Section>}
        {r.progress.length > 1 && <Section title="Your scores over time"><Card><Progress points={r.progress} /></Card></Section>}
        <Section title="How you answered"><Card style={{ gap: 16 }}><View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", gap: 2, height: 14, borderRadius: 14, overflow: "hidden" }}>{([[t.correct, c.brand], [t.wrong, c.danger], [t.skipped, c.lineStrong]] as const).map(([n, color], i) => n > 0 && <View key={i} style={{ flexGrow: n, flexBasis: 0, minWidth: 4, backgroundColor: color }} />)}</View><View style={ui.row}>{([["Right", t.correct, c.brand], ["Wrong", t.wrong, c.danger], ["Skipped", t.skipped, c.lineStrong]] as const).map(([k, n, color]) => <View key={k} style={{ flex: 1 }}><T size="h3">{n}</T><View style={[ui.row, { gap: 6 }]}><View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: color }} /><Muted size="small">{k}</Muted></View></View>)}</View></Card></Section>
        {!r.subject && r.bySubject.length > 0 && <Section title="By subject"><Card style={{ gap: 16 }}>{r.bySubject.map((s) => <View key={s.name} style={{ gap: 6 }}><View style={[ui.row, { justifyContent: "space-between", gap: 12 }]}><T weight="medium" style={{ flex: 1 }}>{s.name}<Muted>{`, ${plural(s.count, "result")}`}</Muted></T><T weight="semi">{s.average}%</T></View><Meter value={s.average} /></View>)}</Card></Section>}
        {r.topics.weak.length > 0 && <Section title="Practise these first"><Card style={{ gap: 16 }}>{r.topics.weak.map((x) => <TopicRow key={x.subject + x.name} {...x} name={r.subject ? x.name : `${x.name}, ${x.subject}`} />)}</Card></Section>}
        {r.topics.strong.length > 0 && <Section title="You know these well"><Card style={{ gap: 16 }}>{r.topics.strong.map((x) => <TopicRow key={x.subject + x.name} {...x} name={r.subject ? x.name : `${x.name}, ${x.subject}`} />)}</Card></Section>}
      </>}
      <Section title="Past exams"><List>{r.rows.map((x) => <Row key={x.id} onPress={x.open ? () => router.push(`/attempts/${x.id}`) : undefined} lead={x.pending ? <DateTile at={x.at} /> : <Ring value={x.percentage} />} title={`${x.title}${x.attemptNo > 1 ? `, attempt ${x.attemptNo}` : ""}`}
        sub={[[x.subject, x.at && `${date(x.at)}, ${time(x.at)}`].filter(Boolean).join(", "), !x.pending && `${x.correct} right, ${x.wrong} wrong, ${x.skipped} skipped, took ${duration(x.seconds)}`, x.feedback && "Feedback saved"].filter(Boolean).join("\n")}
        end={x.pending ? <Badge tone="warn">Being marked</Badge> : <View style={{ alignItems: "flex-end", gap: 4 }}><T weight="medium" size="small">{x.score} of {x.total}</T>{x.passed !== null && <Badge tone={x.passed ? "brand" : "neutral"}>{x.passed ? "Passed" : "Not passed"}</Badge>}</View>} />)}</List></Section>
    </>;
  }}</Ready></Page>;
}

/** Scores over time, with the class average as a dashed line when there is one. */
function Progress({ points }: { points: Report["progress"] }) {
  const c = useColors(), [w, setW] = useState(0), h = 170, pad = 10, left = 40;
  const x = (i: number) => left + (i / (points.length - 1)) * (w - left - pad), y = (v: number) => pad + (1 - v / 100) * (h - 2 * pad), compare = points.filter((p) => p.classAverage !== null).length > 1;
  const path = (get: (p: Report["progress"][number]) => number | null) => points.map((p, i) => [i, get(p)] as const).filter(([, v]) => v !== null).map(([i, v], n) => `${n ? "L" : "M"}${x(i)} ${y(v!)}`).join(" "), key = (label: string, dash: boolean) => <View style={[ui.row, { gap: 8 }]}><Svg width={22} height={4}><Line x1={0} y1={2} x2={22} y2={2} stroke={dash ? c.lineStrong : c.brand} strokeWidth={2.5} strokeDasharray={dash ? "5 4" : undefined} /></Svg><Muted size="small">{label}</Muted></View>;
  return (
    <View accessible accessibilityLabel={`Oldest to newest: ${points.map((p) => `${p.title} ${p.you}%`).join(", ")}`} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ gap: 8 }}>
      <View style={{ height: h }}>{w > 0 && <Svg width={w} height={h}>{[0, 50, 100].map((v) => <Line key={v} x1={left} x2={w} y1={y(v)} y2={y(v)} stroke={c.line} />)}{compare && <Path d={path((p) => p.classAverage)} stroke={c.lineStrong} strokeWidth={2} strokeDasharray="5 5" fill="none" />}<Path d={path((p) => p.you)} stroke={c.brand} strokeWidth={2.5} strokeLinejoin="round" fill="none" />{points.map((p, i) => <Circle key={p.id} cx={x(i)} cy={y(p.you)} r={5} fill={c.brand} stroke={c.surface} strokeWidth={2} />)}</Svg>}
        {[0, 50, 100].map((v) => <Muted key={v} size="small" maxFontSizeMultiplier={1} style={{ position: "absolute", left: 0, top: y(v) - 10, width: left - 8, textAlign: "right" }}>{`${v}%`}</Muted>)}</View>
      <View style={[ui.row, { justifyContent: "space-between", paddingLeft: left }]}><Muted size="small">{points[0]?.at ? day(points[0].at) : ""}</Muted><Muted size="small">{points.at(-1)?.at ? day(points.at(-1)!.at!) : ""}</Muted></View>
      {compare && <View style={[ui.row, { gap: 20, paddingLeft: left }]}>{key("You", false)}{key("Class average", true)}</View>}
    </View>
  );
}
