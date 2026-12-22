import type { LinkItem, Submission, Work } from "@api";
import { useLocalSearchParams } from "expo-router";
import { Link2, Plus, X } from "@/components/icons";
import { useState } from "react";
import { View } from "react-native";
import { Comments } from "@/components/comments";
import { Avatar, Badge, Button, Card, Code, Empty, Field, List, Meter, Muted, Note, Page, Press, Ready, Row, Section, Sheet, T, ui, useAct } from "@/components/ui";
import { useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { dateTime, isPast, plural } from "@/lib/format";
import { go, openLink, openWeb } from "@/lib/go";
import { useColors } from "@/lib/theme";

function Links({ links }: { links: LinkItem[] }) { const c = useColors(); return links.map((l) => <Press key={l.url} role="link" label={l.label || l.url} onPress={() => openLink(l.url)} style={[ui.row, { gap: 10, minHeight: 40 }]}><Link2 size={17} color={c.brandStrong} /><T weight="medium" color={c.brandStrong} style={{ flex: 1 }} numberOfLines={2}>{l.label || l.url}</T></Press>); }

export default function WorkScreen() {
  const { id, workId } = useLocalSearchParams<{ id: string; workId: string }>(), view = useView<Work>(`classes/${id}/classwork/${workId}`), reload = () => void view.load(), me = useMe();
  return (
    <Page view={view}><Ready view={view}>{(w) => <>
      <View style={{ gap: 8 }}><T size="h1">{w.title}</T><Muted>{[w.draft && "Draft, only you can see it", w.points && `${w.points} points`, w.due && `Due ${dateTime(w.due)}`].filter(Boolean).join(". ") || `Posted ${dateTime(w.posted)}`}</Muted></View>
      {(Boolean(w.instructions) || w.links.length > 0) && <Card style={{ gap: 12 }}>{Boolean(w.instructions) && <T selectable>{w.instructions}</T>}<Links links={w.links} /></Card>}
      {w.type === "assignment" && (w.canTeach ? <Marking w={w} reload={reload} /> : w.homework ? <Homework w={w} /> : w.course ? <Course w={w} /> : w.notebook ? <Notebook w={w} reload={reload} /> : w.coding ? <Solve w={w} /> : <Mine key={`${w.mine?.status}${w.mine?.at}`} w={w} reload={reload} />)}
      {!w.canTeach && w.type === "assignment" && <Section title="Ask your teacher privately"><Card><Comments classId={id} parent={workId} items={w.privateComments} canComment label="Write to your teacher" privateFor={me.id} onDone={reload} /></Card></Section>}
      <Section title="Class comments"><Card><Comments classId={id} parent={workId} items={w.comments} canComment={w.canComment} onDone={reload} /></Card></Section>
    </>}</Ready></Page>
  );
}

/** Questions from Practice. Each one opens its own room on the website, and is ticked here once it is solved. */
function Homework({ w }: { w: Work }) {
  const h = w.homework!, m = w.mine, all = h.total > 0 && h.done === h.total, late = isPast(w.due);
  return <Section title="Your work" action={<Badge tone={all ? "brand" : late ? "danger" : "warn"}>{all ? "Finished" : `${h.done} of ${h.total} solved`}</Badge>}>
    {m?.status === "returned" && <Card style={{ gap: 6 }}>{m.grade !== null && <T size="h2">{m.grade} out of {w.points}</T>}{Boolean(m.feedback) && <T>{m.feedback}</T>}</Card>}
    <Muted>{all ? "Every question is solved. There is nothing to turn in." : late && !w.allowLate ? "The due date has passed. What you solve now doesn't count here, but it is still good practice." : "Open a question and solve it. There is nothing to turn in."}</Muted>
    <List>{h.items.map((q) => <Row key={q.key} title={q.title} sub={q.about} onPress={() => go(q.href)} end={<Badge tone={q.state === "done" ? "brand" : q.state === "closed" ? "danger" : "warn"}>{q.state === "done" ? "Solved" : q.state === "late" ? "Solved late" : q.state === "closed" ? "Too late" : q.state === "tried" ? "Try again" : "To do"}</Badge>} />)}</List>
  </Section>;
}

const Returned = ({ w }: { w: Work }) => w.mine?.status === "returned" && <Card style={{ gap: 6 }}>{w.mine.grade !== null && <T size="h2">{w.mine.grade} out of {w.points}</T>}{Boolean(w.mine.feedback) && <T>{w.mine.feedback}</T>}</Card>;
/** Every lesson of a course. It hands itself in with the last one. */
function Course({ w }: { w: Work }) {
  const k = w.course!, late = isPast(w.due);
  return <Section title="Your work" action={<Badge tone={k.all ? "brand" : late ? "danger" : "warn"}>{k.all ? "Finished" : `${k.done} of ${k.total} done`}</Badge>}>
    <Returned w={w} />
    <Card style={{ gap: 14 }}><T size="h3">{k.title}</T><Meter value={k.total ? (k.done / k.total) * 100 : 0} /><Muted>{k.all ? "You finished every lesson. There is nothing to turn in." : "Finish every lesson and this homework turns itself in."}</Muted><Button kind={k.all ? "secondary" : "primary"} onPress={() => go(`/learn/${k.id}`)}>{k.all ? "Open the course" : k.done ? "Go on" : "Start the course"}</Button></Card>
  </Section>;
}
/** Written notes. The page to write on is the website's, and what is written shows up here. */
function Notebook({ w, reload }: { w: Work; reload: () => void }) {
  const { busy, run } = useAct(), n = w.notebook!, m = w.mine, sent = m?.status === "turned_in", closed = isPast(w.due) && !w.allowLate, write = () => void openWeb(`/classes/${w.classId}/classwork/${w.id}`).then(reload);
  const topic = (x: string) => x.replace(/^\s*\d+[.)]\s*/, "").split(/:\s|\s—\s/);
  return <Section title="Your notebook" action={<Badge tone={m && m.status !== "draft" ? "brand" : isPast(w.due) ? "danger" : "warn"}>{m?.status === "returned" ? "Returned" : sent ? "Turned in" : isPast(w.due) ? "Missing" : m?.text ? "Started" : "To do"}</Badge>}>
    <Returned w={w} />
    {n.first && <Card style={{ gap: 6 }}><T weight="semi">First look by AI: {n.first.marks} of {n.first.max}</T><T>{n.first.summary}</T><Muted size="small">Your teacher gives the final marks.</Muted></Card>}
    <Card style={{ gap: 14 }}>
      {m?.text ? <T selectable numberOfLines={12}>{m.text}</T> : n.topics.length > 0 && <View style={{ gap: 10 }}>{n.topics.map((x, i) => { const [name, ...rest] = topic(x); return <View key={i}><T weight="medium">{name}</T>{rest.length > 0 && <Muted size="small">{rest.join(" ")}</Muted>}</View>; })}</View>}
      {sent ? <><Button kind="secondary" onPress={write}>See your notebook</Button><Button kind="quiet" busy={busy} onPress={() => void run("unsubmitWork", { id: w.classId, classworkId: w.id }, reload)}>Take it back to edit</Button></> : closed ? <Muted>The due date has passed and late work isn&apos;t accepted.</Muted> : <Button onPress={write}>{m?.text ? "Go on writing" : "Open the notebook"}</Button>}
    </Card>
  </Section>;
}

/** Solved in Labs, where the tests run and give the marks. */
function Solve({ w }: { w: Work }) {
  const m = w.mine, done = m && m.status !== "draft", closed = isPast(w.due) && !w.allowLate, t = m?.tests;
  return <Section title="Your work" action={<Badge tone={done ? "brand" : isPast(w.due) ? "danger" : "warn"}>{m?.status === "returned" ? (m.grade !== null && w.points !== null ? `${m.grade} of ${w.points}` : "Returned") : done ? "Turned in" : isPast(w.due) ? "Missing" : "To do"}</Badge>}><Card style={{ gap: 14 }}>
    {done ? <>{t && <T weight="semi">{t.passed === t.total ? "Every test passed" : `${t.passed} of ${t.total} tests passed`}</T>}{Boolean(m.feedback) && <T>{m.feedback}</T>}{Boolean(m.text) && <Code>{m.text}</Code>}</> : <T>Write this in {w.coding!.lang}. Your code is checked with {plural(w.coding!.tests, "test")}, and you see your marks at once.</T>}
    {!closed ? <Button kind={done ? "secondary" : "primary"} onPress={() => go(`/labs/${w.id}`)}>{done ? "Open in Labs" : "Solve in Labs"}</Button> : !done && <Muted>The due date has passed and late work isn&apos;t accepted.</Muted>}
  </Card></Section>;
}

function Mine({ w, reload }: { w: Work; reload: () => void }) {
  const c = useColors(), { busy, run } = useAct(), m = w.mine, late = isPast(w.due), locked = late && !w.allowLate, sent = m?.status === "turned_in";
  const [text, setText] = useState(m?.text ?? ""), [links, setLinks] = useState<LinkItem[]>(m?.links ?? []), [url, setUrl] = useState("");
  const all = () => [...links, ...(url.trim() ? [{ label: "", url: url.trim() }] : [])];
  const save = (turnIn: boolean) => void run("saveWork", { id: w.classId, classworkId: w.id, text, links: all(), turnIn }, reload);
  const [badge, tone] = m?.status === "returned" ? ["Returned", "brand"] as const : sent ? [m?.late ? "Turned in late" : "Turned in", "brand"] as const : late ? ["Missing", "danger"] as const : ["To do", "warn"] as const;
  return (
    <Section title="Your work" action={<Badge tone={tone}>{badge}</Badge>}><Card style={{ gap: 16 }}>
      {m?.status === "returned" && <View style={{ backgroundColor: c.brandSoft, borderRadius: 14, padding: 14, gap: 4 }}>{m.grade !== null && <T size="h2">{m.grade} out of {w.points}</T>}{Boolean(m.feedback) && <T>{m.feedback}</T>}</View>}
      {sent ? <>{Boolean(text) && <Code>{text}</Code>}<Links links={links} /><Button kind="secondary" busy={busy} onPress={() => void run("unsubmitWork", { id: w.classId, classworkId: w.id }, reload)}>Unsubmit to change it</Button></> : locked ? <Muted>The due date has passed and late work isn&apos;t accepted.</Muted> : <>
        <Field label="Your answer" multiline value={text} onChangeText={setText} maxLength={50_000} style={{ minHeight: 150 }} />
        {links.map((l, i) => <View key={l.url + i} style={[ui.row, { gap: 8 }]}><Link2 size={17} color={c.muted} /><T style={{ flex: 1 }} numberOfLines={1}>{l.url}</T><Press label="Remove link" style={ui.icon} onPress={() => setLinks(links.filter((_, j) => j !== i))}><X size={18} color={c.muted} /></Press></View>)}
        <View style={[ui.row, { gap: 8, alignItems: "flex-end" }]}><View style={{ flex: 1 }}><Field label="Add a link" value={url} onChangeText={setUrl} placeholder="https://" keyboardType="url" autoCapitalize="none" autoCorrect={false} /></View><Press label="Add link" disabled={!/^https?:\/\/\S+$/i.test(url.trim())} onPress={() => { setLinks(all()); setUrl(""); }} style={[ui.icon, { width: 48, height: 48, backgroundColor: c.sunken }]}><Plus size={20} color={c.ink} /></Press></View>
        <Button busy={busy} disabled={!text.trim() && !all().length} onPress={() => save(true)}>{m?.status === "returned" ? "Turn in again" : "Turn in"}</Button><Button kind="quiet" disabled={busy} onPress={() => save(false)}>Save draft</Button>
      </>}
    </Card></Section>
  );
}

function Marking({ w, reload }: { w: Work; reload: () => void }) {
  const [picked, setPicked] = useState(""), pick = w.students.find((s) => s.id === picked);
  const order = (s: Submission | null) => (s?.status === "turned_in" ? 0 : s ? 2 : 1), list = [...w.students].sort((a, b) => order(a.submission) - order(b.submission)), waiting = w.students.filter((s) => s.submission?.status === "turned_in").length;
  return (
    <Section title="Students" action={<Muted>{w.homework ? `${w.students.filter((s) => w.homework!.solved[s.id] === w.homework!.total).length} finished` : w.course ? `${w.course.finished} finished` : `${waiting} to mark`}</Muted>}>
      {list.length ? <List>{list.map((s) => <Row key={s.id} lead={<Avatar name={s.name} photo={s.photo} size={40} />} title={s.name} sub={s.comments.at(-1)?.author === s.name ? "Sent you a private message" : undefined} end={s.submission ? <Badge tone={s.submission.status === "returned" ? "brand" : "warn"}>{s.submission.status === "returned" ? (s.submission.grade !== null ? `${s.submission.grade}/${w.points}` : "Returned") : s.submission.late ? "Late" : "To mark"}</Badge> : <Muted size="small">{w.homework ? `${w.homework.solved[s.id] ?? 0} of ${w.homework.total} solved` : "Not yet"}</Muted>} onPress={() => setPicked(s.id)} />)}</List> : <Empty title="No students in this class yet" />}
      <Sheet open={Boolean(pick)} onClose={() => setPicked("")} title={pick?.name ?? ""}>{pick && <Grade key={pick.id} w={w} s={pick} reload={reload} onDone={() => { setPicked(""); reload(); }} />}</Sheet>
    </Section>
  );
}
function Grade({ w, s, reload, onDone }: { w: Work; s: Work["students"][number]; reload: () => void; onDone: () => void }) {
  const { busy, run } = useAct(), x = s.submission, [grade, setGrade] = useState(x?.grade?.toString() ?? ""), [feedback, setFeedback] = useState(x?.feedback ?? "");
  return <>{x ? <><Muted>{x.at ? `Turned in ${dateTime(x.at)}${x.late ? ", late" : ""}` : ""}</Muted>{x.tests && <T weight="semi">{x.tests.passed} of {x.tests.total} tests passed</T>}{Boolean(x.text) && <Code>{x.text}</Code>}<Links links={x.links} /></> : <Note tone="neutral">{w.homework ? `Solved ${w.homework.solved[s.id] ?? 0} of ${w.homework.total}. Full marks come by themselves when every question is solved.` : "Hasn't turned this in. You can still give marks and feedback."}</Note>}
    {w.points !== null && <Field label={`Marks out of ${w.points}`} value={grade} onChangeText={(v) => setGrade(v.replace(/[^\d.]/g, ""))} keyboardType="decimal-pad" maxLength={6} />}<Field label="Feedback" value={feedback} onChangeText={setFeedback} multiline maxLength={4000} />
    <Button busy={busy} onPress={() => void run("returnWork", { id: w.classId, classworkId: w.id, studentId: s.id, grade: grade.trim() ? Number(grade) : null, feedback }, onDone)}>Return to student</Button>
    <Section title="Private messages"><Card><Comments classId={w.classId} parent={w.id} items={s.comments} canComment label={`Write to ${s.name.split(" ")[0]}`} privateFor={s.id} onDone={reload} /></Card></Section></>;
}
