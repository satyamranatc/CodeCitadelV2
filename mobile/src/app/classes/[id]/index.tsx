import type { Classwork, Note as NoteItem, People, Stream } from "@api";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { BookOpen, CalendarClock, ClipboardList, Trash2 } from "@/components/icons";
import { useState } from "react";
import { Share, View } from "react-native";
import { AttendanceTab } from "@/components/attendance";
import { LiveDot } from "@/components/classes";
import { Comments } from "@/components/comments";
import { LiveClass } from "@/components/live";
import { SyllabusTab } from "@/components/syllabus";
import { Avatar, Badge, Button, Card, Code, confirm, Cover, DateTile, Empty, Field, List, Muted, Note, Page, Press, Ready, Row, Section, Segments, Sheet, T, ui, useAct } from "@/components/ui";
import { useView } from "@/lib/api";
import { ago, date, dateTime, localInput, plural } from "@/lib/format";
import { go } from "@/lib/go";
import { useColors } from "@/lib/theme";

const TABS = [["stream", "Stream"], ["classwork", "Classwork"], ["live", "Live class"], ["attendance", "Attendance"], ["syllabus", "Syllabus"], ["notes", "Notes"], ["people", "People"]] as const;
type Tab = (typeof TABS)[number][0];
const KINDS = [["resource", "Resource"], ["casual", "Casual"], ["timing", "Class Timing"], ["off", "Class Off"]] as const, KIND_TONE = { resource: "brand", casual: "neutral", timing: "warn", off: "danger" } as const;
type Kind = (typeof KINDS)[number][0];

export default function ClassScreen() {
  const p = useLocalSearchParams<{ id: string; tab?: string }>(), [tab, setTab] = useState<Tab>(TABS.find(([k]) => k === p.tab)?.[0] ?? "stream");
  const view = useView<Stream>(`classes/${p.id}`, 60_000), head = view.data?.head;
  return (
    <Page view={view}>
      <Stack.Screen options={{ title: "" }} />
      <Ready view={view}>{({ head: h }) => <>
        <Cover id={p.id} style={{ minHeight: 138, justifyContent: "flex-end" }}><T size="h1" color="#fff">{h.name}</T><T color="#fff">{[h.section, h.room && `Room ${h.room}`, plural(h.students, "student")].filter(Boolean).join(", ")}</T>
          {h.live && tab !== "live" && <Press onPress={() => setTab("live")} label="Join live class" style={[ui.row, { alignSelf: "flex-start", gap: 8, backgroundColor: "#fff", borderRadius: 22, paddingHorizontal: 16, minHeight: 42, marginTop: 12 }]}><LiveDot /><T weight="semi" color="#be123c">Live now</T></Press>}</Cover>
        {h.archived && <Note tone="warn">This class is archived.</Note>}
        <Segments label="Class sections" items={TABS} value={tab} onChange={setTab} />
      </>}</Ready>
      {head && (tab === "stream" ? <StreamTab data={view.data!} reload={() => void view.load()} /> : tab === "classwork" ? <ClassworkTab id={p.id} canTeach={head.canTeach} /> : tab === "live" ? <LiveClass classId={p.id} canTeach={head.canTeach} archived={head.archived} /> : tab === "attendance" ? <AttendanceTab id={p.id} /> : tab === "syllabus" ? <SyllabusTab id={p.id} /> : tab === "notes" ? <NotesTab id={p.id} /> : <PeopleTab id={p.id} canTeach={head.canTeach} code={head.code} />)}
    </Page>
  );
}

function StreamTab({ data: { head: h, posts, soon }, reload }: { data: Stream; reload: () => void }) {
  const c = useColors(), { busy, run } = useAct(), [write, setWrite] = useState(false), [text, setText] = useState(""), [kind, setKind] = useState<Kind | "">("");
  const when = (x: Stream["soon"][number]) => (x.when === "open" ? "Open now" : `${{ opens: "Opens", closes: "Closes", due: "Due" }[x.when]} ${dateTime(x.at!)}`);
  return <>
    {Boolean(h.description) && <Muted>{h.description}</Muted>}
    {h.canTeach && <Card style={[ui.row, { gap: 14 }]}><View style={{ flex: 1 }}><Muted size="small">Class code</Muted><T size="h1" selectable style={{ letterSpacing: 3 }}>{h.code}</T></View><Button small kind="secondary" onPress={() => void Share.share({ message: `Join ${h.name} on CodeCitadel with the code ${h.code}` })}>Share</Button></Card>}
    {soon.length > 0 && <Section title="Coming up"><List>{soon.map((x) => <Row key={x.key} lead={<DateTile at={x.at} icon={<CalendarClock size={20} color={c.ink} />} />} title={x.title} sub={when(x)} onPress={() => go(x.href)} />)}</List></Section>}
    <Section title="Announcements" action={h.canTeach && <Button small onPress={() => setWrite(true)}>New</Button>}>
      {posts.map((p) => <Card key={p.id} pad={false}><View style={{ padding: 18, gap: 12 }}><View style={[ui.row, { gap: 12 }]}><Avatar name={p.author} photo={p.photo} /><View style={{ flex: 1 }}><T weight="medium">{p.author}</T><Muted size="small">{ago(p.at)}</Muted></View>{p.kind && <Badge tone={KIND_TONE[p.off ? "off" : p.kind]}>{KINDS.find(([k]) => k === (p.off ? "off" : p.kind))![1]}</Badge>}{h.canTeach && <Press label="Delete announcement" style={ui.icon} onPress={() => confirm("Delete this announcement?", "Its comments go too. This can't be undone.", "Delete", () => void run("deleteAnnouncement", { id: h.id, announcementId: p.id }, reload))}><Trash2 size={18} color={c.muted} /></Press>}</View>{Boolean(p.title) && <T size="h3">{p.title}</T>}<T selectable>{p.message}</T></View><View style={{ borderTopWidth: 1, borderColor: c.line, padding: 18 }}><Comments classId={h.id} parent={p.id} items={p.comments} canComment={h.canComment} onDone={reload} /></View></Card>)}
      {!posts.length && <Empty title="No announcements yet">{h.canTeach ? "Post timings, links and reminders for the class." : "Messages from your teacher will appear here."}</Empty>}
    </Section>
    <Sheet open={write} onClose={() => setWrite(false)} title="New announcement"><Field label="Message" multiline autoFocus value={text} onChangeText={setText} maxLength={4000} style={{ minHeight: 160 }} /><View style={{ gap: 8 }}><T weight="medium" size="small">Type</T><Segments<Kind | ""> label="Type of announcement" items={KINDS} value={kind} onChange={setKind} /></View><Button busy={busy} disabled={!text.trim() || !kind} onPress={() => void run("postAnnouncement", { id: h.id, message: text, kind }, () => { setText(""); setKind(""); setWrite(false); reload(); })}>Post to class</Button></Sheet>
  </>;
}

const DUE = [["none", "No due date"], ["1", "Tomorrow"], ["3", "In 3 days"], ["7", "In a week"], ["14", "In 2 weeks"]] as const;
function ClassworkTab({ id, canTeach }: { id: string; canTeach: boolean }) {
  const c = useColors(), view = useView<Classwork>(`classes/${id}/classwork`), [add, setAdd] = useState(false);
  return <>
    <Ready view={view}>{({ work, exams }) => {
      const topics = [...new Set(work.map((w) => w.topic))].sort((a, b) => Number(Boolean(a)) - Number(Boolean(b)));
      return <>
        {canTeach && <Button onPress={() => setAdd(true)}>Add assignment</Button>}
        {topics.map((t) => <Section key={t} title={t || "Classwork"}><List>{work.filter((w) => w.topic === t).map((w) => <Row key={w.id} lead={<View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center" }}>{w.type === "material" ? <BookOpen size={20} color={c.brandStrong} /> : <ClipboardList size={20} color={c.brandStrong} />}</View>} title={w.title} sub={w.due ? `Due ${dateTime(w.due)}` : `Posted ${date(w.posted)}`} end={w.status ? <Badge tone={w.tone}>{w.status}</Badge> : null} chevron={!w.status} onPress={() => router.push(`/classes/${id}/classwork/${w.id}`)} />)}</List></Section>)}
        {exams.length > 0 && <Section title="Exams and quizzes"><List>{exams.map((e) => <Row key={e.id} lead={<DateTile at={e.starts} />} title={e.title} sub={`${dateTime(e.starts)}, ${e.minutes} minutes`} end={e.draft ? <Badge>Draft</Badge> : null} onPress={() => router.push(`/exams/${e.id}`)} />)}</List></Section>}
        {!work.length && !exams.length && <Empty title="No classwork yet">{canTeach ? "Add an assignment with a due date." : "Assignments and study material will appear here."}</Empty>}
      </>;
    }}</Ready>
    <AddWork id={id} open={add} onClose={() => setAdd(false)} onDone={() => void view.load()} />
  </>;
}
function AddWork({ id, open, onClose, onDone }: { id: string; open: boolean; onClose: () => void; onDone: () => void }) {
  const { busy, run } = useAct(), [title, setTitle] = useState(""), [text, setText] = useState(""), [points, setPoints] = useState("10"), [due, setDue] = useState<(typeof DUE)[number][0]>("3"), [today] = useState(() => Date.now());
  // Due dates land at 9 pm India time, when homework is usually finished.
  const dueAt = due === "none" ? undefined : `${localInput(today + Number(due) * 86_400_000).slice(0, 10)}T21:00`;
  const send = () => void run("saveClasswork", { id, type: "assignment", title, instructions: text, points: points.trim() ? Number(points) : null, dueAt, allowLate: true, status: "published" }, () => { setTitle(""); setText(""); onClose(); onDone(); });
  return <Sheet open={open} onClose={onClose} title="Add assignment"><Field label="Title" value={title} onChangeText={setTitle} maxLength={200} autoFocus /><Field label="Instructions" value={text} onChangeText={setText} multiline maxLength={10_000} /><Field label="Points (leave empty for none)" value={points} onChangeText={(v) => setPoints(v.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={4} /><View style={{ gap: 8 }}><T weight="medium" size="small">Due</T><Segments label="Due date" items={DUE} value={due} onChange={setDue} />{dueAt && <Muted size="small">Due {dateTime(`${dueAt}:00+05:30`)}. Late work is accepted and marked as late.</Muted>}</View><Button busy={busy} disabled={!title.trim()} onPress={send}>Publish to class</Button></Sheet>;
}

function NotesTab({ id }: { id: string }) {
  const view = useView<NoteItem[]>(`classes/${id}/notes`), [open, setOpen] = useState<NoteItem | null>(null);
  return <><Ready view={view}>{(notes) => notes.length ? <List>{notes.map((n) => <Row key={n.id} lead={<DateTile at={n.at} />} title={n.title} sub={n.summary.slice(0, 90)} onPress={() => setOpen(n)} />)}</List> : <Empty title="No notes for this class yet">Study material your teacher shares is under Classwork.</Empty>}</Ready>
    <Sheet open={Boolean(open)} onClose={() => setOpen(null)} title={open?.title ?? ""}>{open && <><T selectable>{open.summary}</T>{open.keyPoints.map((k) => <T key={k} selectable>• {k}</T>)}{open.code.map((x) => <View key={x.title} style={{ gap: 8 }}><T size="h3">{x.title}</T><Code>{x.code}</Code>{Boolean(x.explanation) && <Muted>{x.explanation}</Muted>}</View>)}{open.revision.length > 0 && <View style={{ gap: 6 }}><T size="h3">Quick revision</T>{open.revision.map((k) => <T key={k}>• {k}</T>)}</View>}</>}</Sheet></>;
}
function PeopleTab({ id, canTeach, code }: { id: string; canTeach: boolean; code: string }) {
  const view = useView<People>(`classes/${id}/people`), { busy, run } = useAct();
  return <Ready view={view}>{(p) => <>
    <Section title="Teacher"><List>{[<Row key="t" lead={<Avatar name={p.teacher} photo={p.teacherPhoto} />} title={p.teacher} sub="Class teacher" />]}</List></Section>
    <Section title={plural(p.students.length, "student")}>{p.students.length ? <List>{p.students.map((s) => <Row key={s.id} lead={<Avatar name={s.name} photo={s.photo} />} title={s.me ? `${s.name} (you)` : s.name} sub={s.email} onPress={() => router.push(`/community/people/${s.id}`)} />)}</List> : <Empty title="No students yet">{canTeach ? `Share the code ${code}. Students enter it after signing in.` : ""}</Empty>}</Section>
    {!canTeach && <Button kind="danger" busy={busy} onPress={() => confirm("Leave this class?", "You'll need the class code to come back.", "Leave class", () => void run("leaveClass", { id }, () => router.back()))}>Leave class</Button>}
  </>}</Ready>;
}
