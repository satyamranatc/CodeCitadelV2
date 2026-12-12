import type { Around } from "@api";
import { router, useLocalSearchParams } from "expo-router";
import { Bell, PenLine, X } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feed } from "@/components/posts";
import { Avatar, Button, Muted, Note, Press, Segments, T, ui } from "@/components/ui";
import { useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { first } from "@/lib/format";
import { useColors } from "@/lib/theme";

const TABS = [["all", "Everyone"], ["following", "Following"], ["photos", "Photos"], ["saved", "Saved"]] as const;
const EMPTY = { all: "Share something you built, or ask a question.", following: "Follow people to see their posts here.", photos: "Photos people share appear here.", saved: "Press the bookmark on a post to keep it here." };
export default function Community() {
  const me = useMe(), c = useColors(), inset = useSafeAreaInsets(), { tag } = useLocalSearchParams<{ tag?: string }>(), [tab, setTab] = useState<(typeof TABS)[number][0]>("all"), near = useView<Around>("community/around").data;
  return <View style={{ flex: 1 }}><Feed top={inset.top} path={`community?tab=${tag ? "all" : tab}${tag ? `&tag=${encodeURIComponent(tag)}` : ""}`} empty={tag ? "No posts with this tag." : EMPTY[tab]} header={
    <View style={{ gap: 18 }}>
      <View style={[ui.row, { gap: 8 }]}><T size="h1" accessibilityRole="header" style={{ flex: 1 }}>Community</T><Press label={near?.news ? "Activity, new" : "Activity"} onPress={() => router.push("/community/activity")} style={[ui.icon, { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }]}><Bell size={20} color={c.ink} />{near?.news && <View style={{ position: "absolute", top: 9, right: 10, width: 10, height: 10, borderRadius: 10, backgroundColor: c.danger }} />}</Press></View>
      {near?.paused ? <Note tone="warn">A teacher has paused your posting. Talk to them about it.</Note> : <Press label="Write a post" onPress={() => router.push("/community/new")} style={[ui.row, { gap: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12 }]}><Avatar name={me.name} size={40} /><Muted style={{ flex: 1 }}>What are you learning, {first(me.name)}?</Muted><View style={[ui.icon, { backgroundColor: c.brand }]}><PenLine size={18} color={c.onBrand} /></View></Press>}
      {tag ? <View style={[ui.row, { gap: 10 }]}><T size="h2" style={{ flex: 1 }}>#{tag}</T><Button small kind="secondary" icon={<X size={16} color={c.ink} />} onPress={() => router.setParams({ tag: undefined })}>Clear</Button></View> : <Segments label="Posts" items={TABS} value={tab} onChange={setTab} />}
      {!tag && tab === "all" && Boolean(near?.tags.length) && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 18 }}>{near!.tags.map((t) => <Press key={t.tag} role="link" label={`Tag ${t.tag}`} onPress={() => router.setParams({ tag: t.tag })} style={{ paddingVertical: 6 }}><T weight="medium" color={c.brandStrong}>#{t.tag}</T></Press>)}</ScrollView>}
      {tab === "following" && Boolean(near?.people.length) && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 16 }}>{near!.people.map((p) => <Press key={p.id} label={p.name} onPress={() => router.push(`/community/people/${p.id}`)} style={{ width: 72, alignItems: "center", gap: 6 }}><Avatar name={p.name} size={56} /><T size="small" numberOfLines={1}>{first(p.name)}</T></Press>)}</ScrollView>}
    </View>} /></View>;
}
