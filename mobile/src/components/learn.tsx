import type { CourseCard, LessonRow } from "@api";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";
import { useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { plural } from "@/lib/format";
import { go } from "@/lib/go";
import { useColors } from "@/lib/theme";
import { Art } from "./art";
import { Check, CirclePlay, FileText } from "./icons";
import { Badge, Button, Card, Meter, Muted, Press, T, ui } from "./ui";

export const clock = (sec: number) => { const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), two = (n: number) => String(n).padStart(2, "0"); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
export const howLong = (sec: number) => { const m = Math.max(1, Math.round(sec / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };
export const openCourse = (id: string) => router.push(`/learn/${id}` as never), openLesson = (id: string, lesson: string) => router.push(`/learn/${id}/${lesson}` as never);

/** The course that was open last and isn't finished. */
export const goOn = (list: CourseCard[] | undefined) => list?.find((c) => c.mine && c.mine.percent > 0 && c.mine.percent < 100) ?? list?.find((c) => c.mine && c.mine.percent < 100);
export function GoOn({ c: k }: { c: CourseCard }) {
  return <Card style={{ gap: 14 }}><View style={[ui.row, { gap: 14 }]}><Art name={k.art} size={72} /><View style={{ flex: 1 }}><Muted size="small">Go on with {k.title}</Muted><T size="h3">{k.mine!.title}</T><Muted size="small">{k.mine!.done} of {plural(k.count, "lesson")} done</Muted></View></View><Meter value={k.mine!.percent} /><Button onPress={() => openLesson(k.id, k.mine!.next)}>Continue</Button></Card>;
}
export function CourseTile({ c: k }: { c: CourseCard }) {
  const c = useColors();
  return <Press label={`${k.title}. ${k.topic}, ${plural(k.count, "lesson")}`} onPress={() => openCourse(k.id)}><Card pad={false}>
    <View style={{ height: 124, backgroundColor: c.brandSoft, paddingHorizontal: 18, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}><View style={{ alignSelf: "flex-start", paddingTop: 14, gap: 8 }}><T weight="semi" size="small" color={c.brandStrong}>{k.topic}</T>{!k.published && <Badge tone="warn">Draft</Badge>}</View><Art name={k.art} size={104} /></View>
    <View style={{ padding: 18, gap: 6 }}><T size="h2">{k.title}</T>{Boolean(k.summary) && <Muted numberOfLines={2}>{k.summary}</Muted>}<Muted size="small">{[k.level, plural(k.count, "lesson"), k.seconds ? howLong(k.seconds) : ""].filter(Boolean).join(", ")}</Muted>{k.mine && <View style={{ gap: 6, paddingTop: 4 }}><Meter value={k.mine.percent} /><T size="small" weight="medium" color={c.brandStrong}>{k.mine.percent === 100 ? "Finished" : `${k.mine.done} of ${k.count} done`}</T></View>}</View>
  </Card></Press>;
}
/** The lessons under their headings. `now` is the one that is open. */
export function Lessons({ course, sections, done, now, onPick }: { course: string; sections: { name: string; items: LessonRow[] }[]; done: string[]; now?: string; onPick?: () => void }) {
  const c = useColors(), all = sections.flatMap((s) => s.items);
  return <Card pad={false}>{sections.map((s, i) => <View key={i}>{Boolean(s.name) && <View style={[ui.row, { backgroundColor: c.sunken, paddingHorizontal: 16, paddingVertical: 12, justifyContent: "space-between", gap: 12 }]}><T weight="semi" style={{ flex: 1 }}>{s.name}</T><Muted size="small">{s.items.filter((l) => done.includes(l.id)).length} of {s.items.length}</Muted></View>}{s.items.map((l, j) => {
    const read = done.includes(l.id), on = l.id === now;
    return <Press key={l.id} selected={on} label={`${l.title}${read ? ", done" : ""}`} onPress={() => { onPick?.(); if (!on) { if (now) router.replace(`/learn/${course}/${l.id}` as never); else openLesson(course, l.id); } }} style={[ui.row, { gap: 12, minHeight: 58, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: j || s.name ? 1 : 0, borderColor: c.line, backgroundColor: on ? c.brandSoft : undefined }]}>{read ? <Check filled size={28} color={c.brand} /> : <View style={{ width: 28, height: 28, borderRadius: 28, backgroundColor: c.sunken, alignItems: "center", justifyContent: "center" }}><T size="small" weight="semi" color={c.muted} allowFontScaling={false}>{all.indexOf(l) + 1}</T></View>}<T weight={on ? "semi" : "medium"} color={on ? c.brandStrong : c.ink} style={{ flex: 1 }}>{l.title}</T>{l.video ? <CirclePlay size={16} color={c.muted} /> : <FileText size={16} color={c.muted} />}<Muted size="small">{l.video ? (l.seconds ? clock(l.seconds) : "Video") : "Read"}</Muted></Press>;
  })}</View>)}</Card>;
}

/** Everything to learn with. The ones with their own screens open here, and the rest open on the website inside the app. */
export const LEARN = [["/learn", "Courses", "rocket"], ["/problems", "Practice", "target"], ["/labs", "Labs", "browser"], ["/communication", "Speaking", "bubble"], ["/data-lab", "Data labs", "database"], ["/design", "Design", "palette"], ["/notes", "Notes", "books"], ["/roadmap", "Roadmap", "tree"], ["/projects", "Projects", "blocks"], ["/career", "Career", "cup"]] as const;
function Tile({ href, name, art, wide }: { href: string; name: string; art: string; wide?: boolean }) {
  const c = useColors();
  return <Press role="link" label={name} onPress={() => go(href)} style={{ width: wide ? undefined : 92, flexBasis: wide ? "30%" : undefined, flexGrow: wide ? 1 : 0, alignItems: "center", gap: 6, paddingVertical: 14, paddingHorizontal: 6, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}><Art name={art} size={52} /><T size="small" weight="medium" numberOfLines={1} maxFontSizeMultiplier={1.15}>{name}</T></Press>;
}
export const LearnGrid = () => <View style={[ui.wrap, { gap: 10 }]}>{LEARN.map(([href, name, art]) => <Tile key={href} wide {...{ href, name, art }} />)}<View style={{ flexBasis: "30%", flexGrow: 1 }} /><View style={{ flexBasis: "30%", flexGrow: 1 }} /></View>;
/** For the student's home: the course to go on with, and a row of everything else. */
export function LearnRow() {
  const next = goOn(useView<CourseCard[]>("courses", 0, 120_000).data), student = useMe().role === "student";
  return <>{student && next && <GoOn c={next} />}<ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>{LEARN.map(([href, name, art]) => <Tile key={href} {...{ href, name, art }} />)}</ScrollView></>;
}
