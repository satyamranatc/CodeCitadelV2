import type { ExamLobby, ExamStaff, Monitor, MonitorRow } from "@api";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Avatar, Badge, Button, Card, confirm, Empty, Field, List, Muted, Note, Page, Ready, Row, Section, Segments, Sheet, T, ui, useAct } from "@/components/ui";
import { useView } from "@/lib/api";
import { clock, dateTime, plural, time } from "@/lib/format";
import { openWeb } from "@/lib/go";
import { useColors } from "@/lib/theme";

function Facts({ items }: { items: (readonly [string, string | number])[] }) {
  return <View style={[ui.wrap, { rowGap: 18 }]}>{items.map(([k, v]) => <View key={k} style={{ width: "50%" }}><Muted size="small">{k}</Muted><T size="h2">{v}</T></View>)}</View>;
}
export default function ExamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), view = useView<ExamLobby | ExamStaff>(`exams/${id}`, 30_000);
  return <Page view={view}><Ready view={view}>{(e) => <><View style={{ gap: 4 }}><T size="h1">{e.title}</T>{Boolean(e.subject) && <Muted>{e.subject}</Muted>}</View>{e.kind === "lobby" ? <Lobby e={e} /> : <Staff e={e} />}</>}</Ready></Page>;
}

function Lobby({ e }: { e: ExamLobby }) {
  const canStart = e.phase === "open" && (e.working || e.left === null || e.left > 0), again = e.used > 0 && !e.working;
  const rules = [
    `Your ${e.minutes} minutes start when you press Start, and keep running if you leave.`,
    "Answers save by themselves. If your internet drops, they stay on this phone until it's back.",
    e.negative > 0 && `A wrong answer takes away ${plural(e.negative, "mark")}.`,
    e.monitoring !== "off" && "Leaving the app during the exam is recorded for your teacher. You get a warning each time, and leaving more than 4 times ends the exam. Turn on Do Not Disturb before you start.",
    e.monitoring === "strict" && "Copying and screenshots are turned off.",
    e.monitoring === "strict" && e.violationLimit > 0 && `The exam is submitted after ${plural(e.violationLimit, "alert")}.`,
  ].filter(Boolean) as string[];
  return <>
    <Card><Facts items={[["Questions", e.questions], ["Time", `${e.minutes} min`], ["Marks", e.marks], ["Pass mark", e.pass]]} /></Card>
    <Muted>{e.phase === "upcoming" ? `Opens ${dateTime(e.starts)}.` : e.phase === "open" ? (e.ends ? `Open until ${dateTime(e.ends)}.` : "Open now, with no closing time.") : `Closed ${dateTime(e.ends ?? e.starts)}.`}</Muted>
    {Boolean(e.description) && <T>{e.description}</T>}
    {(canStart || e.phase === "upcoming") && <Section title="Before you start"><Card style={{ gap: 14 }}>{rules.map((r, i) => <View key={r} style={[ui.row, { alignItems: "flex-start", gap: 12 }]}><T weight="semi">{i + 1}</T><T style={{ flex: 1 }}>{r}</T></View>)}</Card></Section>}
    <View style={{ gap: 12 }}>
      {canStart && <Button onPress={() => router.push(`/exams/${e.id}/take`)}>{e.working ? "Continue exam" : again ? "Try again" : "Start exam"}</Button>}
      {canStart && again && e.left !== null && <Muted center size="small">{plural(e.left, "attempt")} left</Muted>}
      {e.attemptId && !e.working && <Button kind="secondary" onPress={() => router.push(`/attempts/${e.attemptId}`)}>See your result</Button>}
      {!canStart && e.phase === "open" && <Muted center>You&apos;ve used all your attempts.</Muted>}
    </View>
  </>;
}

function Staff({ e }: { e: ExamStaff }) {
  const [tab, setTab] = useState<"monitor" | "results">(e.phase === "open" ? "monitor" : "results"), waiting = e.rows.reduce((n, r) => n + r.toMark, 0), avg = e.rows.length ? Math.round(e.rows.reduce((n, r) => n + r.percentage, 0) / e.rows.length) : null;
  return <>
    <Muted>{e.phase === "draft" ? "Draft. Students can't see it yet." : e.phase === "upcoming" ? `Opens ${dateTime(e.starts)}` : e.phase === "open" ? (e.ends ? `Open until ${dateTime(e.ends)}` : "Open now") : `Closed ${dateTime(e.ends ?? e.starts)}`}</Muted>
    <Segments label="Exam sections" items={[["monitor", "Live monitor"], ["results", "Results"]] as const} value={tab} onChange={setTab} />
    {tab === "monitor" ? <MonitorView id={e.id} /> : <>
      <Card><Facts items={[["Submitted", e.rows.length], ["Average", avg === null ? "None yet" : `${avg}%`], ["Answers to mark", waiting], ["Total marks", e.marks]]} /></Card>
      {e.rows.length ? <List>{e.rows.map((r) => <Row key={r.id} lead={<Avatar name={r.name} size={40} />} title={r.name} sub={`${r.score} of ${r.total} marks`} end={r.toMark ? <Badge tone="warn">{`${r.toMark} to mark`}</Badge> : <T weight="semi">{Math.round(r.percentage)}%</T>} onPress={() => router.push(`/attempts/${r.id}`)} />)}</List> : <Empty title="No submissions yet">Results appear here as students submit.</Empty>}
    </>}
    <Button kind="secondary" onPress={() => void openWeb(`/exams/${e.id}`)}>Edit on the website</Button>
  </>;
}
const BAND = { high: ["danger", "High"], medium: ["warn", "Medium"], low: ["neutral", "Low"] } as const;
function MonitorView({ id }: { id: string }) {
  const c = useColors(), view = useView<Monitor>(`/api/exams/${id}/monitor`, 5000), [pick, setPick] = useState(""), chosen = view.data?.rows.find((r) => r.id === pick);
  return <><Ready view={view}>{(m) => !m.rows.length ? <Empty title="Nobody has started yet">Students appear here as soon as they start.</Empty> : <View style={{ gap: 14 }}>
    {m.monitoring === "off" && <Note tone="warn">Monitoring is off for this exam, so only progress is shown.</Note>}
    <Muted>{m.rows.filter((r) => r.state !== "submitted").length} writing, {m.rows.filter((r) => r.state === "submitted").length} submitted. Updates every 5 seconds.</Muted>
    <List>{m.rows.map((r) => <Row key={r.id} lead={<View><Avatar name={r.name} size={40} /><View style={{ position: "absolute", right: -1, bottom: -1, width: 13, height: 13, borderRadius: 13, borderWidth: 2, borderColor: c.surface, backgroundColor: r.state === "online" ? c.brand : r.state === "away" ? c.danger : c.lineStrong }} /></View>} title={r.name} sub={r.state === "submitted" ? `Submitted, ${r.score}/${r.totalMarks}` : `${r.state === "away" ? "Not responding, " : ""}${r.answered} of ${r.total} answered, ${clock(r.deadline - m.now)} left`} end={<Badge tone={BAND[r.band][0]}>{BAND[r.band][1]}</Badge>} onPress={() => setPick(r.id)} />)}</List>
    <Muted size="small">Alerts are signs worth checking, not proof. A phone call can trigger one, so talk to the student before deciding.</Muted>
  </View>}</Ready><Sheet open={Boolean(chosen)} onClose={() => setPick("")} title={chosen?.name ?? ""}>{chosen && <Watch examId={id} r={chosen} reload={() => void view.load()} close={() => setPick("")} />}</Sheet></>;
}
function Watch({ examId, r, reload, close }: { examId: string; r: MonitorRow; reload: () => void; close: () => void }) {
  const c = useColors(), { busy, run } = useAct(), [text, setText] = useState(""), base = { examId, attemptId: r.id };
  return <>
    {r.state === "submitted" ? <Button onPress={() => { close(); router.push(`/attempts/${r.id}`); }}>Open answers</Button> : <>
      <Field label="Message to this student" value={text} onChangeText={setText} maxLength={300} multiline style={{ minHeight: 80 }} /><Button busy={busy} disabled={!text.trim()} onPress={() => void run("superviseAttempt", { action: "message", ...base, text }, () => setText(""))}>Send message</Button>
      <Button kind="secondary" disabled={busy} onPress={() => void run("superviseAttempt", { action: "extend", ...base, minutes: 5 }, reload)}>Add 5 minutes</Button>
      <Button kind="danger" disabled={busy} onPress={() => confirm(`Submit for ${r.name}?`, "Their exam ends now with the answers saved so far. This can't be undone.", "Submit exam", () => void run("superviseAttempt", { action: "submit", ...base }, () => { close(); reload(); }))}>Submit for them</Button></>}
    <Section title="Activity">{r.events.length ? <Card style={{ gap: 12 }}>{[...r.events].reverse().map((e) => <View key={e.id} style={[ui.row, { gap: 14, alignItems: "flex-start" }]}><Muted style={{ width: 74 }}>{time(e.at)}</Muted><T style={{ flex: 1 }} color={c.ink}>{e.label}</T></View>)}</Card> : <Muted>Nothing recorded.</Muted>}</Section>
  </>;
}
