import type { Attendance, Mark, MyAttendance, TakeAttendance, Tone } from "@api";
import { useState } from "react";
import { View } from "react-native";
import { stale, useView } from "@/lib/api";
import { parts, plural } from "@/lib/format";
import { useColors } from "@/lib/theme";
import { Check, ChevronRight } from "./icons";
import { Avatar, Badge, Button, Card, confirm, Empty, Field, List, Muted, Press, Ready, Ring, Row, Section, Sheet, T, ui, useAct } from "./ui";

const MARKS: [Mark, string][] = [["offline", "Offline"], ["online", "Online"], ["absent", "Absent"], ["off", "Off"]];
/** Present and late are older marks. They are still shown, but no longer given. */
const LABEL: Record<Mark, readonly [string, Tone]> = { offline: ["Offline", "brand"], online: ["Online", "brand"], present: ["Present", "brand"], late: ["Late", "warn"], absent: ["Absent", "danger"], off: ["Off", "neutral"] };
const markOf = (x: { mark: Mark | null; how?: Mark | null }) => x.how ?? x.mark;

export function AttendanceTab({ id }: { id: string }) {
  const [day, setDay] = useState(""), view = useView<Attendance>(`classes/${id}/attendance${day ? `?day=${day}` : ""}`);
  // The home screen shows who came too, so it must be read again.
  const changed = () => { stale("home"); void view.load(); };
  // Starts again whenever the saved marks differ, so an old copy on the phone never overwrites newer ones.
  return <Ready view={view}>{(a) => a.kind === "mine" ? <Mine a={a} /> : <Take key={`${a.day}${a.taken}${a.held}${a.students.map((s) => s.id + markOf(s)).join("")}`} id={id} a={a} onDay={setDay} onDone={changed} />}</Ready>;
}

function Mine({ a }: { a: MyAttendance }) {
  if (!a.days.length) return <Empty title="No attendance yet">Your days show up here once your teacher starts taking attendance.</Empty>;
  return <>
    {a.percent !== null && <Card style={[ui.row, { gap: 18 }]}><Ring size={88} value={a.percent} /><View style={{ flex: 1 }}><T size="h3">You came to {a.attended} of {plural(a.held, "class", "classes")}</T><Muted>{[a.late && `Late ${plural(a.late, "time")}`, a.absent && `Absent ${plural(a.absent, "time")}`].filter(Boolean).join(". ") || "You haven't missed one."}</Muted></View></Card>}
    <Section title="Day by day"><List>{a.days.map((d) => { const p = parts(d.at); return <Row key={d.day} title={`${p.weekday}, ${p.day} ${p.month}`} sub={markOf(d) ? undefined : d.note} end={markOf(d) ? <Badge tone={LABEL[markOf(d)!][1]}>{LABEL[markOf(d)!][0]}</Badge> : <Badge>No class</Badge>} />; })}</List></Section>
  </>;
}

/** Everyone starts as offline, so a teacher only taps the few who joined online or are missing. */
function Take({ id, a, onDay, onDone }: { id: string; a: TakeAttendance; onDay: (d: string) => void; onDone: () => void }) {
  const c = useColors(), { busy, run } = useAct(), p = parts(a.at), [off, setOff] = useState(false), [note, setNote] = useState("");
  const [marks, setMarks] = useState<Record<string, Mark | null>>(() => Object.fromEntries(a.students.map((s) => [s.id, markOf(s) === "present" ? "offline" as const : markOf(s)]))), [dirty, setDirty] = useState(!a.taken);
  const set = (next: Record<string, Mark | null>) => { setMarks(next); setDirty(true); }, count = (m: Mark) => a.students.filter((s) => marks[s.id] === m).length;
  const given = a.students.flatMap((s) => (marks[s.id] ? [{ student: s.id, mark: marks[s.id]! }] : [])), open = a.students.length - given.length, where = { id, day: a.day }, late = count("late"), absent = count("absent"), online = count("online"), away = count("off"), here = count("offline") + online + late;
  const fill: Record<Mark, readonly [string, string]> = { offline: [c.brand, c.onBrand], online: ["#0369a1", "#ffffff"], present: [c.brand, c.onBrand], late: [c.warn, c.surface], absent: [c.danger, c.surface], off: [c.ink, c.bg] };
  const arrow = (to: string | null, label: string, back: boolean) => <Press label={label} disabled={!to} onPress={() => onDay(to!)} style={[ui.icon, { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, opacity: to ? 1 : 0.4 }]}><View style={back ? { transform: [{ rotate: "180deg" }] } : undefined}><ChevronRight size={20} color={c.ink} /></View></Press>;
  if (!a.students.length) return <Empty title="No students yet">Once students join, you can take attendance here.</Empty>;
  return <>
    <View style={[ui.row, { gap: 12 }]}>{arrow(a.before, "Earlier day", true)}<View style={{ flex: 1, alignItems: "center" }}><T size="h2" accessibilityRole="header">{a.today ? "Today" : p.weekday}, {p.day} {p.month}</T>{Boolean(a.time) && <Muted size="small">{a.time}</Muted>}</View>{arrow(a.after, "Later day", false)}</View>
    {a.taken && !a.held ? <Card style={{ gap: 12 }}><View><T size="h3">No class on this day</T><Muted>{a.note ? `${a.note}. ` : ""}It doesn&apos;t count in anyone&apos;s attendance.</Muted></View><Button kind="secondary" busy={busy} onPress={() => void run("clearAttendance", where, onDone)}>Take attendance instead</Button></Card> : <View style={{ gap: 12 }}>
      <List>{a.students.map((s) => <View key={s.id} style={{ padding: 14, gap: 10 }}><View style={[ui.row, { gap: 12 }]}><Avatar name={s.name} photo={s.photo} size={36} /><T weight="medium" style={{ flex: 1 }} numberOfLines={1}>{s.name}</T><Muted size="small">{marks[s.id] ? s.roll : "Not marked"}</Muted></View>
        <View accessibilityRole="radiogroup" accessibilityLabel={s.name} style={[ui.row, { gap: 4, padding: 4, borderRadius: 13, backgroundColor: c.sunken }]}>{MARKS.map(([k, text]) => { const on = marks[s.id] === k; return <Press key={k} role="radio" selected={on} buzz label={`${s.name}, ${text}`} onPress={() => set({ ...marks, [s.id]: k })} style={{ flex: 1, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: on ? fill[k][0] : undefined }}><T size="small" weight="semi" color={on ? fill[k][1] : c.muted} maxFontSizeMultiplier={1.2}>{text}</T></Press>; })}</View></View>)}</List>
      <Card style={{ gap: 12 }}><View accessibilityLiveRegion="polite"><T weight="semi">{here} of {a.students.length} here</T><Muted size="small">{[online && `${online} online`, late && `${late} late`, away && `${away} off`, absent && `${absent} absent`, open && `${open} not marked`].filter(Boolean).join(", ") || "Nobody is absent"}</Muted></View>
        {dirty ? <Button busy={busy} disabled={!given.length} onPress={() => void run("saveAttendance", { ...where, marks: given }, () => { setDirty(false); onDone(); })}>{a.taken ? "Save changes" : "Save attendance"}</Button> : <View style={[ui.row, { gap: 8, minHeight: 48, justifyContent: "center" }]}><Check size={20} filled color={c.brandStrong} /><T weight="medium" color={c.brandStrong}>Saved</T></View>}</Card>
      <View style={[ui.wrap, { gap: 4 }]}>
        {online + late + absent + away + open > 0 && <Button small kind="quiet" onPress={() => set(Object.fromEntries(a.students.map((s) => [s.id, "offline" as const])))}>Mark everyone offline</Button>}
        <Button small kind="quiet" onPress={() => setOff(true)}>There was no class</Button>
        {a.taken && <Button small kind="quiet" onPress={() => confirm("Remove this day's attendance?", `The marks of ${plural(given.length, "student")} for this day are deleted.`, "Remove", () => void run("clearAttendance", where, onDone))}>Remove this day</Button>}
      </View>
    </View>}
    {a.all.length > 0 && <Section title="So far"><List>{a.all.map((s) => <Row key={s.id} lead={<Avatar name={s.name} photo={s.photo} />} title={s.name} sub={s.sub} end={<T weight="semi" color={s.low ? c.danger : c.ink}>{s.percent}%</T>} />)}</List></Section>}
    <Sheet open={off} onClose={() => setOff(false)} title="No class on this day?"><Muted>{`It won't count in anyone's attendance.${a.taken && a.held ? " The marks already saved for this day are removed." : ""}`}</Muted><Field label="Reason (optional)" placeholder="Holiday" value={note} onChangeText={setNote} maxLength={120} /><Button busy={busy} onPress={() => void run("markNoClass", { ...where, note }, () => { setOff(false); onDone(); })}>Mark as no class</Button></Sheet>
  </>;
}
