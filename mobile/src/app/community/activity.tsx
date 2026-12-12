import type { Activity, Around } from "@api";
import { router } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { Avatar, Empty, List, Page, Ready, Row } from "@/components/ui";
import { act, peek, put, useView } from "@/lib/api";
import { ago } from "@/lib/format";
import { useColors } from "@/lib/theme";

const SAID = { like: "liked your post", reply: "replied to your post", follow: "followed you" };
export default function ActivityScreen() {
  const view = useView<Activity[]>("community/activity"), c = useColors(), ready = Boolean(view.data);
  useEffect(() => { if (ready) void act("markSeen", {}).then(() => { const a = peek<Around>("community/around"); if (a) put("community/around", { ...a, news: false }); }).catch(() => {}); }, [ready]);
  return <Page view={view}><Ready view={view}>{(list) => list.length ? <List>{list.map((n) => <Row key={n.id} lead={<Avatar name={n.from.name} photo={n.from.photo} size={42} />} title={`${n.from.name} ${SAID[n.kind]}`} sub={[ago(n.at), n.text.slice(0, 70)].filter(Boolean).join(", ")} chevron={!n.isNew} end={n.isNew ? <View accessibilityLabel="New" style={{ width: 10, height: 10, borderRadius: 10, backgroundColor: c.brand }} /> : null} onPress={() => router.push(n.kind === "follow" ? `/community/people/${n.from.id}` : `/community/${n.post}`)} />)}</List> : <Empty title="No activity yet">Likes, replies and new followers appear here.</Empty>}</Ready></Page>;
}
