import type { HomeCard, Insights } from "@api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import { ago, dateTime, day, parts, plural } from "@/lib/format";
import { go } from "@/lib/go";
import { useColors } from "@/lib/theme";
import { TopicRow } from "./feedback";
import { ArrowRight, CalendarClock, ChartUp, ClipboardList, Clock, Layers, Trophy, type Icon } from "./icons";
import { Avatar, Badge, Card, Muted, Press, Ring, T, ui } from "./ui";

function Head({ icon: I, title, sub, tone }: { icon: Icon; title: string; sub?: string; tone?: "warn" | "danger" }) {
  const c = useColors(), [bg, fg] = tone === "danger" ? [c.dangerSoft, c.danger] : tone === "warn" ? [c.warnSoft, c.warn] : [c.brandSoft, c.brandStrong];
  return <View style={[ui.row, { gap: 12 }]}><View style={{ width: 42, height: 42, borderRadius: 42, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}><I size={21} filled color={fg} /></View><View style={{ flex: 1 }}><T weight="semi" numberOfLines={1}>{title}</T>{Boolean(sub) && <Muted size="small" numberOfLines={1}>{sub}</Muted>}</View></View>;
}
function Go({ children, onPress, strong }: { children: string; onPress: () => void; strong?: boolean }) {
  const c = useColors(), ink = strong ? c.onBrand : c.brandStrong;
  return <Press label={children} onPress={onPress} style={[ui.row, { minHeight: 48, borderRadius: 14, paddingHorizontal: 16, justifyContent: "space-between", backgroundColor: strong ? c.brand : c.brandSoft }]}><T weight="semi" color={ink}>{children}</T><ArrowRight size={20} color={ink} /></Press>;
}
const Box = ({ children }: { children: ReactNode }) => <Card style={{ gap: 16 }}>{children}</Card>;

/** What a student's home mixes in between community posts. A kind added later is skipped, not shown broken. */
export function FeedCard({ card: k }: { card: HomeCard }) {
  if (k.kind === "todo") { const running = k.urgent === "In progress", late = k.urgent === "Late"; return <Box><Head icon={k.what === "Assignment" ? Layers : ClipboardList} tone={late ? "danger" : k.urgent ? "warn" : undefined} title={running ? `${k.what} in progress` : late ? `${k.what} is late` : `${k.what} for you`} sub={k.where} /><View><T size="h2">{k.title}</T><Muted>{running ? "Your timer is running." : k.due ? `Due ${dateTime(k.due)}` : "No due date"}</Muted></View><Go strong onPress={() => go(k.href)}>{running ? "Continue" : k.what === "Assignment" ? "Open assignment" : `Go to ${k.what.toLowerCase()}`}</Go></Box>; }
  if (k.kind === "result") return <Box><Head icon={Trophy} title={k.pending ? "Being marked" : "Your result is here"} sub={[k.subject, k.at && ago(k.at)].filter(Boolean).join(", ")} /><View style={[ui.row, { gap: 18 }]}>{!k.pending && <Ring size={88} value={k.percentage} />}<View style={{ flex: 1 }}><T size="h2">{k.title}</T><Muted>{k.pending ? "Your score will show here soon." : `${k.score} out of ${k.total} marks`}</Muted></View></View><Go onPress={() => go(k.href)}>{k.pending ? "See your answers" : "See feedback and your plan"}</Go></Box>;
  if (k.kind === "notice") return <Box><View style={[ui.row, { gap: 12 }]}><Avatar name={k.author} photo={k.photo} /><View style={{ flex: 1 }}><View style={[ui.row, { gap: 8 }]}><T weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>{k.author}</T><Badge tone="brand">Teacher</Badge></View><Muted size="small" numberOfLines={1}>{k.className}, {ago(k.at)}</Muted></View></View>{Boolean(k.title) && <T size="h3">{k.title}</T>}<T>{k.text}</T><Go onPress={() => go(k.href)}>Open class</Go></Box>;
  if (k.kind === "opens") return <Box><Head icon={CalendarClock} title="Coming up" sub={k.where} /><View><T size="h2">{k.title}</T><Muted>Opens {dateTime(k.at)}. {plural(k.questions, "question")}, {k.minutes} minutes.</Muted></View><Go onPress={() => go(k.href)}>See details</Go></Box>;
  if (k.kind === "practise") return <Box><Head icon={Clock} title="Good to practise next" sub="From your exam feedback" />{k.topics.map((t) => <TopicRow key={t.subject + t.name} name={`${t.name}, ${t.subject}`} right={t.right} total={t.total} />)}<Go onPress={() => router.push("/results")}>Open report card</Go></Box>;
  if (k.kind === "progress") return <Box><Head icon={ChartUp} title="Your last exams" sub={`${k.average}% on average`} /><Scores scores={k.scores} /><Go onPress={() => router.push("/results")}>Open report card</Go></Box>;
  return null;
}
function Scores({ scores }: { scores: { id: string; title: string; percentage: number }[] }) {
  const c = useColors();
  return <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10, height: 130 }}>{scores.map((s, i) => <Press key={s.id} label={`${s.title}, ${s.percentage} percent`} onPress={() => router.push(`/attempts/${s.id}`)} style={{ flex: 1, height: "100%", justifyContent: "flex-end", alignItems: "center", gap: 4 }}><T size="small" weight="semi" maxFontSizeMultiplier={1.1}>{s.percentage}%</T><View style={{ width: "100%", maxWidth: 46, height: Math.max(4, s.percentage), borderTopLeftRadius: 7, borderTopRightRadius: 7, backgroundColor: i === scores.length - 1 ? c.brand : c.brandPale }} /></Press>)}</View>;
}
/** How many exams were handed in each day. */
export function DayBars({ days }: { days: Insights["days"] }) {
  const c = useColors(), top = Math.max(1, ...days.map((d) => d.count)), sum = days.reduce((n, d) => n + d.count, 0);
  return <View accessible accessibilityLabel={`${sum} exams handed in over ${days.length} days. ${days.filter((d) => d.count).map((d) => `${day(d.at)}: ${d.count}`).join(", ")}`} style={{ gap: 8 }}><View style={{ flexDirection: "row", alignItems: "flex-end", gap: 5, height: 120, borderBottomWidth: 1, borderColor: c.line }}>{days.map((d, i) => <View key={d.at} style={{ flex: 1, alignItems: "center" }}>{d.count > 0 && <Muted size="small" maxFontSizeMultiplier={1}>{d.count}</Muted>}<View style={{ width: "100%", height: d.count ? 8 + (d.count / top) * 86 : 3, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: d.count ? (i === days.length - 1 ? c.brand : c.brandPale) : c.line }} /></View>)}</View><View style={[ui.row, { justifyContent: "space-between" }]}><Muted size="small">{days[0] ? `${parts(days[0].at).day} ${parts(days[0].at).month}` : ""}</Muted><Muted size="small">Today</Muted></View></View>;
}
