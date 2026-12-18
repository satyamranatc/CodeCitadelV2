import type { AttemptView } from "@api";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { ExamFeedback } from "@/components/feedback";
import { Badge, Button, Card, Code, Empty, Field, Muted, Note, Option, Page, Ready, Ring, T, ui, useAct } from "@/components/ui";
import { useView } from "@/lib/api";
import { dateTime, duration } from "@/lib/format";
import { useColors } from "@/lib/theme";

const REASON: Record<string, string> = { time: "Time ran out, so your saved answers were submitted.", violations: "The alert limit was reached, so your saved answers were submitted. Talk to your teacher if something went wrong.", left: "You left the exam more than 4 times, so it was ended with the answers you had saved. Talk to your teacher if something went wrong.", teacher: "Your teacher submitted it for you." };
export default function Attempt() {
  const { id } = useLocalSearchParams<{ id: string }>(), view = useView<AttemptView>(`attempts/${id}`, 30_000), c = useColors(), { load } = view, writing = view.data?.aiFeedback?.state === "working";
  useEffect(() => { if (!writing) return; const t = setInterval(() => void load(), 3000); return () => clearInterval(t); }, [writing, load]);
  return (
    <Page view={view}><Ready view={view}>{(a) => a.working ? <Empty title={a.staff ? `${a.student} is still writing` : "You're still writing this exam"} action={<Button onPress={() => router.replace(`/exams/${a.examId}`)}>{a.staff ? "Open monitor" : "Continue exam"}</Button>} /> : <>
      <View style={{ gap: 4 }}><T size="h1">{a.title}</T><Muted>{[a.staff && a.student, a.at && `Submitted ${dateTime(a.at)}`].filter(Boolean).join(", ")}</Muted></View>
      {Boolean(REASON[a.reason]) && <Note tone="warn">{REASON[a.reason]!}</Note>}
      <Card style={{ gap: 20 }}><View style={[ui.row, { gap: 20 }]}><Ring size={108} value={a.percentage} /><View style={{ flex: 1, gap: 8 }}><T size="h2">{a.score} out of {a.total}</T>{a.waiting ? <Badge tone="warn">{`${a.waiting} ${a.staff ? "to mark" : "being marked"}`}</Badge> : <Badge tone={a.passed ? "brand" : "neutral"}>{a.passed ? "Passed" : "Below pass mark"}</Badge>}</View></View>
        <View style={[ui.row, { borderTopWidth: 1, borderColor: c.line, paddingTop: 16 }]}>{([["Correct", a.correct], ["Wrong", a.wrong], ["Skipped", a.skipped], ["Time", duration(a.seconds)]] as const).map(([k, v]) => <View key={k} style={{ flex: 1 }}><T size="h3">{v}</T><Muted size="small">{k}</Muted></View>)}</View></Card>
      {a.aiFeedback && <ExamFeedback attemptId={a.id} view={a.aiFeedback} staff={a.staff} reload={load} />}
      {Boolean(a.keyRule) && <Note tone="neutral">{a.keyRule === "never" ? "Your teacher has chosen not to show the correct answers." : "Correct answers appear here after the exam closes."}</Note>}
      <View style={{ gap: 14 }}>{a.items.map((q) => <Card key={q.id} style={{ gap: 14 }}>
        <View style={[ui.row, { justifyContent: "space-between" }]}><Muted>Question {q.n}</Muted>{Boolean(q.verdict) && <Badge tone={q.tone}>{q.verdict}</Badge>}</View><T weight="medium" selectable>{q.text}</T>
        {Boolean(q.imageUrl) && <Image source={q.imageUrl} contentFit="contain" accessibilityLabel="Shown with the question" style={{ width: "100%", height: 200, borderRadius: 12, backgroundColor: c.sunken }} />}{Boolean(q.code) && <Code>{q.code}</Code>}
        {q.options.length > 0 && !q.coding && <View style={{ gap: 8 }}>{q.options.map((o) => <Option key={o.id} letter={o.id} text={o.text} on={q.chosen === o.id} tone={q.right === o.id ? "right" : q.right && q.chosen === o.id ? "wrong" : undefined} />)}{Boolean(q.chosen) && <Muted size="small">{a.staff ? "Their" : "Your"} answer: {q.chosen}</Muted>}</View>}
        {Boolean(q.answerCode) && <Code>{q.answerCode}</Code>}{Boolean(q.feedback) && <View style={{ gap: 4 }}><T weight="semi">Feedback{q.byAi && <Muted> (marked by AI{a.staff ? ", you can change it" : ""})</Muted>}</T><T>{q.feedback}</T></View>}
        {Boolean(q.explanation) && <View style={{ gap: 4 }}><T weight="semi">Explanation</T>{q.coding ? <Code>{q.explanation}</Code> : <Muted>{q.explanation}</Muted>}</View>}
        {a.canMark && q.coding && Boolean(q.answerCode.trim()) && <Marks key={`${q.marks}${q.feedback}`} id={a.id} q={q} onDone={() => void view.load()} />}
      </Card>)}</View>
    </>}</Ready></Page>
  );
}
function Marks({ id, q, onDone }: { id: string; q: AttemptView["items"][number]; onDone: () => void }) {
  const { busy, run } = useAct(), [marks, setMarks] = useState(String(q.marks)), [feedback, setFeedback] = useState(q.feedback);
  return <View style={{ gap: 12 }}><Field label={`Marks out of ${q.max}`} value={marks} onChangeText={(v) => setMarks(v.replace(/[^\d.]/g, ""))} keyboardType="decimal-pad" maxLength={6} /><Field label="Feedback" value={feedback} onChangeText={setFeedback} multiline maxLength={4000} style={{ minHeight: 80 }} /><Button kind="secondary" busy={busy} disabled={!marks.trim()} onPress={() => void run("markAnswer", { attemptId: id, questionId: q.id, marks: Number(marks), feedback }, onDone)}>Save marks</Button></View>;
}
