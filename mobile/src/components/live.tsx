import type { Live, LiveActivity } from "@api";
import { useIsFocused } from "expo-router";
import { fetch as streamFetch } from "expo/fetch";
import { Plus } from "./icons";
import { useEffect, useRef, useState } from "react";
import { AppState, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { act, authHeader, BASE, put, useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { plural, time } from "@/lib/format";
import { useColors } from "@/lib/theme";
import { LiveDot } from "./classes";
import { lookForRoll, RollDesk } from "./roll";
import { Avatar, Badge, Button, Card, Code, CodeField, confirm, Empty, Field, List, Muted, Note, Option, Press, Ready, Row, Section, Sheet, T, ui, useAct } from "./ui";

/** One open stream brings every change the moment it happens. If it can't open, the screen asks every few seconds. */
function useLive(classId: string) {
  const path = `/api/live/${classId}`, [streaming, setStreaming] = useState(false), focused = useIsFocused();
  const view = useView<Live>(path, streaming ? 45_000 : 6000), live = view.data?.live ?? false;
  useEffect(() => {
    if (!live || !focused) return;
    let stop = new AbortController(), over = false;
    const listen = async () => {
      while (!over) {
        if (AppState.currentState === "active") {
          stop = new AbortController();
          try {
            const res = await streamFetch(`${BASE}${path}/stream`, { headers: authHeader(), signal: stop.signal, credentials: "omit" }), reader = res.ok ? res.body?.getReader() : undefined;
            if (reader) {
              const text = new TextDecoder(); let rest = "";
              for (;;) {
                const { done, value } = await reader.read();
                if (done || over) break;
                const events = (rest + text.decode(value, { stream: true })).split("\n\n"); rest = events.pop() ?? "";
                for (const e of events) { const data = e.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5)).join(""); if (data.trim()) { setStreaming(true); put(path, JSON.parse(data)); } }
              }
            }
          } catch { /* asking covers the gap until the next try */ }
          setStreaming(false);
        }
        await new Promise((r) => setTimeout(r, 3000));
      }
    };
    void listen();
    const sub = AppState.addEventListener("change", (s) => { if (s === "background") stop.abort(); });
    return () => { over = true; stop.abort(); sub.remove(); setStreaming(false); };
  }, [live, focused, path]);
  return view;
}

export function LiveClass({ classId, canTeach, archived }: { classId: string; canTeach: boolean; archived: boolean }) {
  const view = useLive(classId), { busy, run } = useAct(), [topic, setTopic] = useState(""), [ask, setAsk] = useState(false), c = useColors();
  const room = view.data?.live ? view.data : null, reload = () => void view.load();
  const asked = !canTeach && room?.roll?.open ? room.roll.key : "";
  useEffect(() => { if (asked) lookForRoll(); }, [asked]);
  return (
    <Ready view={view}>{(d) => {
      if (!d.live) return canTeach ? archived ? <Empty title="This class is archived">Restore it on the website to teach live.</Empty> : <Card style={{ gap: 14 }}><T size="h2">Start a live class</T><Muted>Students are told on their home screen. Attendance is taken as they join, and you can ask the ones in the room to mark theirs.</Muted><Field label="Today's topic (optional)" value={topic} onChangeText={setTopic} maxLength={120} /><Button busy={busy} onPress={() => void run("startLive", { id: classId, title: topic }, () => { setTopic(""); reload(); })}>Start live class</Button></Card>
        : <Empty title="No live class right now">This screen switches over on its own when your teacher starts.</Empty>;
      const now = d.activities.find((a) => a.open), past = d.activities.filter((a) => a !== now), here = d.roster.filter((r) => r.present || r.marked);
      return <>
        <Card style={{ gap: 14 }}><View style={[ui.row, { gap: 12 }]}><LiveDot /><View style={{ flex: 1 }}><T size="h3">{d.title}</T><Muted size="small">Started {time(d.startedAt)}, {plural(d.presentCount, "student")} here</Muted></View></View>
          {canTeach && <View style={[ui.row, { gap: 10 }]}><Button style={{ flex: 1 }} icon={<Plus size={18} color={c.onBrand} />} onPress={() => setAsk(true)}>Ask</Button><Button style={{ flex: 1 }} kind="danger" busy={busy} onPress={() => confirm("End the live class?", "Any open question closes. Attendance and answers are kept.", "End class", () => void run("endLive", { id: classId }, reload))}>End class</Button></View>}</Card>
        {canTeach && <RollDesk classId={classId} room={d} reload={reload} />}
        {/* Opening the screen is only looking around, as on the website: somebody may be sitting in the classroom. */}
        {!canTeach && !d.joined && <Card style={{ gap: 14 }}><View><T weight="semi">You’re only looking around</T><Muted size="small">At home? Join, and you’re marked online. In the classroom you don’t have to.</Muted></View><Button busy={busy} onPress={() => void run("joinLive", { id: classId }, reload)}>Join class</Button></Card>}
        {now ? <Animated.View key={now.id} entering={FadeInDown.duration(260)}><Question a={now} classId={classId} canTeach={canTeach} present={d.presentCount} reload={reload} /></Animated.View> : !canTeach && <Empty title="Waiting for the next question">It will appear here by itself.</Empty>}
        {past.length > 0 && <Section title="Earlier questions"><View style={{ gap: 14 }}>{past.map((a) => <Question key={a.id} a={a} classId={classId} canTeach={canTeach} present={d.presentCount} reload={reload} />)}</View></Section>}
        {canTeach && d.roster.length > 0 && <Section title={`Here today, ${here.length} of ${d.roster.length}`}><List>{[...d.roster].sort((x, y) => Number(here.includes(y)) - Number(here.includes(x))).map((r) => <Row key={r.id} lead={<Avatar name={r.name} photo={r.photo} size={36} />} title={r.name} end={here.includes(r) ? <Badge tone="brand">Here</Badge> : <Muted size="small">Not yet</Muted>} />)}</List></Section>}
        {canTeach && <Ask classId={classId} replacing={Boolean(now)} open={ask} onClose={() => setAsk(false)} onDone={reload} />}
      </>;
    }}</Ready>
  );
}

function Votes({ a }: { a: LiveActivity }) {
  const c = useColors();
  return <View style={{ gap: 8 }}>{a.options.map((o) => { const n = a.counts?.[o.id] ?? 0, share = a.responses ? Math.round((n / a.responses) * 100) : 0, right = o.id === a.correctAnswer, mine = a.mine?.option === o.id; return (
    <View key={o.id} accessible accessibilityLabel={`${o.id}. ${o.text}. ${share} percent${right ? ", correct" : ""}${mine ? ", your answer" : ""}`} style={[ui.row, { minHeight: 52, gap: 12, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1.5, borderColor: right ? c.brand : c.line, overflow: "hidden" }]}><View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${share}%`, backgroundColor: right ? c.brandSoft : c.sunken }} /><T weight="semi">{o.id}</T><View style={{ flex: 1 }}><T>{o.text}</T>{(mine || right) && <Muted size="small">{[mine && "Your answer", right && "Correct"].filter(Boolean).join(", ")}</Muted>}</View><T weight="medium">{share}%</T></View>); })}</View>;
}
const Samples = ({ a }: { a: LiveActivity }) => a.samples.map((s, i) => <Code key={i}>{`Input\n${s.input || "(none)"}\n\nOutput\n${s.output}`}</Code>);

function Question({ a, classId, canTeach, present, reload }: { a: LiveActivity; classId: string; canTeach: boolean; present: number; reload: () => void }) {
  const c = useColors(), { busy, run } = useAct(), [code, setCode] = useState(a.mine?.code || a.starterCode), [sent, setSent] = useState(""), [peek, setPeek] = useState(false), [open, setOpen] = useState<LiveActivity["answers"][number] | null>(null);
  const answer = (d: { option?: string; code?: string }) => { setSent(d.option ?? ""); void run("answerLive", { id: classId, activityId: a.id, ...d }, reload, true).then(() => setSent("")); };
  const m = a.mine, status = m ? (a.type === "practical" ? (m.pending ? "Being marked" : `${m.marks} of ${a.marks} marks`) : a.open ? "Answer sent" : m.isCorrect ? "Correct" : "Not correct") : a.open ? plural(a.marks, "mark") : "Not answered";
  const tone = !m ? "neutral" : m.pending ? "warn" : a.open && a.type === "mcq" ? "brand" : m.isCorrect || m.marks > 0 ? "brand" : "danger";
  return (
    <Card style={{ gap: 14, borderColor: a.open ? c.brand : c.line }}>
      <View style={[ui.row, { justifyContent: "space-between", gap: 10 }]}><Muted>{canTeach ? `${a.responses} of ${present} answered` : a.open ? "Answer now" : "Closed"}</Muted>{canTeach ? a.open && <Button small busy={busy} onPress={() => void run("closeQuestion", { id: classId, activityId: a.id }, reload)}>Close and show</Button> : <Badge tone={tone}>{status}</Badge>}</View>
      <T size="lead" weight="medium" selectable>{a.question}</T>
      {a.type === "mcq" ? canTeach ? <>{a.open && !peek ? a.options.map((o) => <View key={o.id} style={[ui.row, { gap: 12 }]}><T weight="semi">{o.id}</T><T style={{ flex: 1 }}>{o.text}</T></View>) : <Votes a={a} />}{a.open && <Button small kind="quiet" onPress={() => setPeek(!peek)}>{peek ? "Hide votes and answer" : "Show votes and answer"}</Button>}</>
        : a.open ? <View accessibilityRole="radiogroup" style={{ gap: 10 }}>{a.options.map((o) => { const on = (sent || m?.option) === o.id; return <Option key={o.id} letter={o.id} text={o.text} on={on} disabled={busy || m?.changesLeft === 0} onPress={() => { if (!on) answer({ option: o.id }); }} />; })}{m && <Muted size="small">{m.changesLeft ? `You can change it ${plural(m.changesLeft, "more time")}.` : "Your answer is locked."}</Muted>}</View> : <Votes a={a} />
        : <><Samples a={a} />{canTeach ? a.answers.map((r) => <Row key={r.id} title={r.name} lead={<Avatar name={r.name} size={36} />} end={<Badge tone={r.pending ? "warn" : r.isCorrect ? "brand" : "danger"}>{r.pending ? "To mark" : `${r.marks}/${a.marks}`}</Badge>} onPress={() => setOpen(r)} />) : a.open ? <><CodeField label={`Your ${a.language} code`} value={code} onChange={setCode} max={20_000} /><Button busy={busy} disabled={!code.trim()} onPress={() => answer({ code })}>{m ? "Send again" : "Send answer"}</Button></> : m && <Code>{m.code}</Code>}{Boolean(m?.feedback) && <Note>{m!.feedback}</Note>}</>}
      {Boolean(a.explanation) && (!canTeach || !a.open || peek) && <Muted>{a.explanation}</Muted>}
      <Sheet open={Boolean(open)} onClose={() => setOpen(null)} title={open?.name ?? ""}>{open && <Mark key={open.id} r={open} max={a.marks} classId={classId} onDone={() => { setOpen(null); reload(); }} />}</Sheet>
    </Card>
  );
}
function Mark({ r, max, classId, onDone }: { r: LiveActivity["answers"][number]; max: number; classId: string; onDone: () => void }) {
  const { busy, run } = useAct(), [marks, setMarks] = useState(String(r.marks));
  return <><Code>{r.code}</Code>{Boolean(r.feedback) && <Note>{r.feedback}</Note>}<Field label={`Marks out of ${max}`} value={marks} onChangeText={(v) => setMarks(v.replace(/[^\d.]/g, ""))} keyboardType="decimal-pad" /><Button busy={busy} disabled={!marks.trim()} onPress={() => void run("markLiveAnswer", { id: classId, responseId: r.id, marks: Number(marks) }, onDone)}>Save marks</Button></>;
}

const LETTERS = ["A", "B", "C", "D"] as const, BLANK = ["", "", "", ""];
function Ask({ classId, replacing, open, onClose, onDone }: { classId: string; replacing: boolean; open: boolean; onClose: () => void; onDone: () => void }) {
  const me = useMe(), c = useColors(), { busy, run } = useAct(), [q, setQ] = useState(""), [opts, setOpts] = useState(BLANK), [right, setRight] = useState(""), [why, setWhy] = useState(""), [prompt, setPrompt] = useState("");
  const clear = () => { setQ(""); setOpts(BLANK); setRight(""); setWhy(""); setPrompt(""); };
  const send = () => void run("askQuestion", { id: classId, type: "mcq", question: q, marks: 1, explanation: why, options: LETTERS.map((id, i) => ({ id, text: opts[i]! })).filter((o) => o.text.trim()), correctAnswer: right }, () => { clear(); onClose(); onDone(); });
  const draft = () => void run<{ question: string; options: { id: string; text: string }[]; correctAnswer: string; explanation: string }>("draftWithAi", { type: "mcq", prompt }, (d) => { if (d) { setQ(d.question); setOpts(LETTERS.map((l) => d.options.find((o) => o.id === l)?.text ?? "")); setRight(d.correctAnswer); setWhy(d.explanation); } });
  return (
    <Sheet open={open} onClose={onClose} title="Ask the class">
      {me.hasAi && <Card style={{ gap: 12 }}><Field label="Describe a question" value={prompt} onChangeText={setPrompt} placeholder="List slicing with negative steps" maxLength={2000} /><Button kind="secondary" busy={busy} disabled={!prompt.trim()} onPress={draft}>Draft with AI</Button></Card>}
      <Field label="Question" value={q} onChangeText={setQ} multiline maxLength={4000} />
      <View style={{ gap: 10 }}><Muted size="small">Press a letter to mark the correct option.</Muted>{LETTERS.map((l, i) => <View key={l} style={[ui.row, { gap: 10, alignItems: "flex-end" }]}><Press role="radio" selected={right === l} buzz label={`${l} is correct`} onPress={() => setRight(l)} style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 1.5, borderColor: right === l ? c.brand : c.lineStrong, backgroundColor: right === l ? c.brand : c.surface, alignItems: "center", justifyContent: "center" }}><T weight="semi" color={right === l ? c.onBrand : c.ink}>{l}</T></Press><View style={{ flex: 1 }}><Field label={`Option ${l}`} value={opts[i]!} onChangeText={(v) => setOpts(opts.map((x, j) => (j === i ? v : x)))} maxLength={500} /></View></View>)}</View>
      <Field label="Explanation (optional)" value={why} onChangeText={setWhy} multiline maxLength={2000} style={{ minHeight: 80 }} />
      <Button busy={busy} disabled={!q.trim() || !right} onPress={send}>Send to class</Button>{replacing && <Muted size="small">This closes the question that&apos;s open now.</Muted>}<Muted size="small">Coding questions can be asked from the website.</Muted>
    </Sheet>
  );
}
