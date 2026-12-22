import type { CoursePage } from "@api";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { Art } from "@/components/art";
import { Check } from "@/components/icons";
import { howLong, Lessons, openLesson } from "@/components/learn";
import { Avatar, Badge, Button, Card, List, Meter, Muted, Page, Ready, Row, Section, T, ui } from "@/components/ui";
import { useView } from "@/lib/api";
import { learns, useMe } from "@/lib/auth";
import { plural } from "@/lib/format";
import { openWeb } from "@/lib/go";
import { useColors } from "@/lib/theme";

export default function Course() {
  const { id } = useLocalSearchParams<{ id: string }>(), view = useView<CoursePage>(`courses/${id}`), c = useColors(), staff = !learns(useMe().role);
  return <Page view={view}><Ready view={view}>{(k) => { const first = k.mine?.next || k.sections[0]?.items[0]?.id; return <>
    <View style={{ gap: 16, padding: 20, borderRadius: 22, backgroundColor: c.brandSoft }}>
      <View style={{ flexDirection: "row", gap: 10 }}><View style={{ flex: 1, gap: 4 }}><T weight="medium" color={c.brandStrong}>{k.topic}</T><T size="h1">{k.title}</T>{!k.published && <Badge tone="warn">Draft, hidden from students</Badge>}</View><Art name={k.art} size={92} /></View>
      {Boolean(k.summary) && <T>{k.summary}</T>}
      <Muted size="small">{[k.level, plural(k.count, "lesson"), k.seconds ? `${howLong(k.seconds)} of video` : "", k.students ? plural(k.students, "student") : ""].filter(Boolean).join(", ")}. Made by {k.by}.</Muted>
      {first && <Button onPress={() => openLesson(k.id, first)}>{staff ? "Open the first lesson" : k.mine?.percent === 100 ? "Watch it again" : k.mine ? "Continue" : "Start the course"}</Button>}
      {k.mine && <View style={{ gap: 8 }}><View style={[ui.row, { justifyContent: "space-between" }]}><T size="small" weight="medium">{k.mine.done} of {plural(k.count, "lesson")} done</T><T size="small" weight="semi">{k.mine.percent}%</T></View><Meter value={k.mine.percent} /></View>}
      {k.canEdit && <Button kind="secondary" onPress={() => void openWeb(`/learn/${k.id}/edit`)}>Edit on the website</Button>}
    </View>
    {k.learn.length > 0 && <Section title="After this, you can"><Card style={{ gap: 12 }}>{k.learn.map((x) => <View key={x} style={{ flexDirection: "row", gap: 10 }}><Check filled size={22} color={c.brand} /><T style={{ flex: 1 }}>{x}</T></View>)}</Card></Section>}
    <Section title="Lessons"><Lessons course={k.id} sections={k.sections} done={k.done} /></Section>
    {k.learners.length > 0 && <Section title="Your students"><List>{k.learners.map((p) => <Row key={p.id} lead={<Avatar name={p.name} photo={p.photo} />} title={p.name} sub={p.percent === 100 ? "Finished" : `${p.done} of ${k.count} done${p.last ? `. Last open: ${p.last}` : ""}`} end={<T weight="semi">{p.percent}%</T>} />)}</List></Section>}
  </>; }}</Ready></Page>;
}
