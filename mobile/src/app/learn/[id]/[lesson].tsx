import type { Lesson as L } from "@api";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, Link2 } from "@/components/icons";
import { Lessons } from "@/components/learn";
import { Pieces } from "@/components/pieces";
import { Button, Empty, List, Muted, Ready, Row, Section, Sheet, T, ui, useAct } from "@/components/ui";
import { Video } from "@/components/video";
import { act, stale, useView } from "@/lib/api";
import { learns, useMe } from "@/lib/auth";
import { openLink } from "@/lib/go";
import { useColors } from "@/lib/theme";

/** The video stays at the top while the notes move under it. */
function Room({ l, id, set, staff }: { l: L; id: string; set: (f: (old: L) => L) => void; staff: boolean }) {
  const c = useColors(), inset = useSafeAreaInsets(), { busy, run } = useAct(), [list, setList] = useState(false), read = l.done.includes(l.id), last = l.done.length + (read ? 0 : 1) >= l.course.count;
  const mark = (on: boolean, quiet = false) => { if (!staff) void run("markLesson", { id, lesson: l.id, on }, () => { set((o) => ({ ...o, done: on ? [...new Set([...o.done, l.id])] : o.done.filter((x) => x !== l.id) })); stale("courses"); }, quiet); };
  const open = (to: string) => router.replace(`/learn/${id}/${to}` as never);
  return <View style={{ flex: 1, backgroundColor: c.bg }}>
    {Boolean(l.video) && <Video video={l.video} title={l.title} start={l.start} onTime={staff ? undefined : (place) => { void act("keepPlace", { id, lesson: l.id, place: Math.min(86_400, place) }).then(() => stale("courses")).catch(() => {}); }} onDone={() => { if (!read) mark(true, true); }} />}
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: inset.bottom + 40, gap: 24, width: "100%", maxWidth: 720, alignSelf: "center" }}>
      <View style={{ gap: 14 }}><View><Muted size="small">Lesson {l.n} of {l.course.count}{l.section ? `, ${l.section}` : ""}</Muted><T size="h1" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 32 }}>{l.title}</T></View>
        <View style={[ui.row, { gap: 10 }]}>{!staff && <Button kind="secondary" busy={busy} style={{ flex: 1 }} icon={read ? <Check filled size={20} color={c.brand} /> : undefined} onPress={() => mark(!read)}>{read ? "Done" : "Mark as done"}</Button>}{l.after ? <Button style={{ flex: 1 }} onPress={() => { if (!read && !l.video) mark(true, true); open(l.after!.id); }}>Next lesson</Button> : !staff && read && last ? null : <Button style={{ flex: 1 }} onPress={() => router.back()}>Back to course</Button>}</View>
        <Button kind="quiet" onPress={() => setList(true)}>{`All lessons, ${l.course.sections.flatMap((s) => s.items).filter((x) => l.done.includes(x.id)).length} of ${l.course.count} done`}</Button></View>
      {!staff && read && last && <Empty title="You finished the course">Every lesson is done. Come back whenever you want to see one again.</Empty>}
      {l.notes.length > 0 ? <Pieces list={l.notes} art={l.course.art} /> : !l.video && <Empty title="Nothing here yet">The teacher hasn&apos;t written this lesson yet.</Empty>}
      {l.links.length > 0 && <Section title="Links"><List>{l.links.map((x) => <Row key={x.url} lead={<Link2 size={20} color={c.brandStrong} />} title={x.label || x.url.replace(/^https?:\/\//, "")} onPress={() => openLink(x.url)} />)}</List></Section>}
    </ScrollView>
    <Sheet open={list} onClose={() => setList(false)} title={l.course.title}><Lessons course={id} sections={l.course.sections} done={l.done} now={l.id} onPick={() => setList(false)} /></Sheet>
  </View>;
}
export default function LessonScreen() {
  const { id, lesson } = useLocalSearchParams<{ id: string; lesson: string }>(), view = useView<L>(`courses/${id}/${lesson}`, 0, 600_000), staff = !learns(useMe().role), c = useColors();
  return <><Stack.Screen options={{ title: view.data?.course.title ?? "" }} />{view.data ? <Room key={view.data.id} l={view.data} id={id} set={view.set} staff={staff} /> : <View style={{ flex: 1, backgroundColor: c.bg, padding: 16 }}><Ready view={view}>{() => null}</Ready></View>}</>;
}
