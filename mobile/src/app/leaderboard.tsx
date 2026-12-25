import type { Board } from "@api";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Avatar, Card, Empty, List, Muted, Page, Press, Ready, Row, Segments, T, ui } from "@/components/ui";
import { Open } from "@/components/lock";
import { useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { first } from "@/lib/format";
import { useColors } from "@/lib/theme";

function Standings() {
  const me = useMe(), c = useColors(), [cls, setCls] = useState(""), [period, setPeriod] = useState<"all" | "month" | "week">("all");
  const view = useView<Board>(`leaderboard?class=${cls}&period=${period}`), classes = useView<Board>("leaderboard?class=&period=all").data?.classes ?? [];
  const open = (id: string) => router.push(`/community/people/${id}`);
  return <Page view={view}>
    <View style={{ gap: 12 }}><Segments label="Time" items={[["all", "All time"], ["month", "30 days"], ["week", "7 days"]] as const} value={period} onChange={setPeriod} />{classes.length > 1 && <Segments label="Class" items={[["", "All classes"], ...classes.map((k) => [k.id, k.name] as const)]} value={cls} onChange={setCls} />}</View>
    <Ready view={view}>{({ rows }) => rows.length ? <>
      {rows.length > 2 && <Card style={[ui.row, { alignItems: "flex-end", gap: 10, paddingBottom: 0 }]}>{[1, 0, 2].map((i) => { const r = rows[i]!; return <Press key={r.id} onPress={() => open(r.id)} label={`Rank ${r.rank}, ${r.name}, ${r.points} points`} style={{ flex: 1, alignItems: "center", gap: 6 }}><Avatar name={r.name} photo={r.photo} size={i ? 48 : 60} /><T weight="medium" numberOfLines={1}>{first(r.name)}</T><View style={{ alignSelf: "stretch", alignItems: "center", paddingTop: 12, height: [112, 84, 64][i], borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: i ? c.brandSoft : c.brand }}><T size="h2" color={i ? c.ink : c.onBrand}>{r.rank}</T><T size="small" color={i ? c.muted : c.onBrand}>{r.points} pts</T></View></Press>; })}</Card>}
      <List>{rows.map((r) => <Row key={r.id} lead={<View style={[ui.row, { gap: 12 }]}><T weight="semi" style={{ width: 26 }} center color={c.muted}>{r.rank}</T><Avatar name={r.name} photo={r.photo} size={38} /></View>} title={r.id === me.id ? `${r.name} (you)` : r.name} sub={[r.practice ? `${r.practice} solved` : "No questions yet", r.average !== null && `${r.average}% in exams`].filter(Boolean).join(", ")} end={<T weight="semi">{r.points}</T>} chevron={false} onPress={() => open(r.id)} />)}</List>
      <Muted size="small">A question earns 10 to 30 points, and a right quiz answer 2. An hour of study and a day in class earn 10 each, a post 5 and a reply 2. Exams are apart and earn no points.</Muted>
    </> : <Empty title="No points yet">Points come from solving questions, study time, classes and the community.</Empty>}</Ready>
  </Page>;
}
export default function Leaderboard() { return <Open tool="Leaderboard"><Standings /></Open>; }
