import type { Around, FeedPage } from "@api";
import { router, useLocalSearchParams } from "expo-router";
import { Bell, MessageCircle, X } from "@/components/icons";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feed, PeopleRow, recentPeople } from "@/components/posts";
import { Button, Note, Press, T, Tabs, ui } from "@/components/ui";
import { useView } from "@/lib/api";
import { useColors } from "@/lib/theme";

const TABS = [["all", "All"], ["teachers", "Teachers"], ["following", "Following"], ["photos", "Photos"], ["saved", "Saved"]] as const;
const EMPTY = { all: "Share something you built, or ask a question.", teachers: "What your teachers share appears here.", following: "Follow people to see their posts here.", photos: "Photos people share appear here.", saved: "Press the bookmark on a post to keep it here." };
export default function Community() {
  const c = useColors(), inset = useSafeAreaInsets(), { tag } = useLocalSearchParams<{ tag?: string }>(), [tab, setTab] = useState<(typeof TABS)[number][0]>("all"), near = useView<Around>("community/around").data, posts = useView<FeedPage>("community?tab=all", 0, 120_000).data?.posts, [now] = useState(() => Date.now());
  return <View style={{ flex: 1 }}><Feed top={inset.top} path={`community?tab=${tag ? "all" : tab}${tag ? `&tag=${encodeURIComponent(tag)}` : ""}`} grid={!tag && (tab === "photos" || tab === "saved")} empty={tag ? "No posts with this tag." : EMPTY[tab]} header={
    <View style={{ gap: 18 }}>
      <View style={[ui.row, { gap: 8 }]}><T size="h1" accessibilityRole="header" style={{ flex: 1 }}>Community</T><Press label={near?.unread ? `Messages, ${near.unread} new` : "Messages"} onPress={() => router.push("/messages" as never)} style={[ui.icon, { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }]}><MessageCircle size={20} color={c.ink} />{Boolean(near?.unread) && <View style={{ position: "absolute", top: -3, right: -3, minWidth: 20, height: 20, borderRadius: 20, paddingHorizontal: 5, backgroundColor: c.danger, alignItems: "center", justifyContent: "center" }}><T size="small" weight="semi" color={c.bg === "#000000" ? "#1b0509" : "#fff"} allowFontScaling={false} style={{ fontSize: 12, lineHeight: 16 }}>{Math.min(99, near!.unread!)}</T></View>}</Press><Press label={near?.news ? "Activity, new" : "Activity"} onPress={() => router.push("/community/activity")} style={[ui.icon, { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }]}><Bell size={20} color={c.ink} />{near?.news && <View style={{ position: "absolute", top: 9, right: 10, width: 10, height: 10, borderRadius: 10, backgroundColor: c.danger }} />}</Press></View>
      {near?.paused && <Note tone="warn">A teacher has paused your posting. Talk to them about it.</Note>}
      {!tag && <PeopleRow today={recentPeople(posts, now)} others={near?.people ?? []} />}
      {tag ? <View style={[ui.row, { gap: 10 }]}><T size="h2" style={{ flex: 1 }}>#{tag}</T><Button small kind="secondary" icon={<X size={16} color={c.ink} />} onPress={() => router.setParams({ tag: undefined })}>Clear</Button></View> : <Tabs label="Posts" items={TABS} value={tab} onChange={setTab} />}
      {!tag && tab === "all" && Boolean(near?.tags.length) && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 18 }}>{near!.tags.map((t) => <Press key={t.tag} role="link" label={`Tag ${t.tag}`} onPress={() => router.setParams({ tag: t.tag })} style={{ paddingVertical: 6 }}><T weight="medium" color={c.brandStrong}>#{t.tag}</T></Press>)}</ScrollView>}
    </View>} /></View>;
}
