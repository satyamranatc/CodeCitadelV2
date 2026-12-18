import type { Profile } from "@api";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Feed, Role } from "@/components/posts";
import { Avatar, Button, confirm, Field, Muted, Note, Ready, Sheet, T, ui, useAct } from "@/components/ui";
import { stale, useView } from "@/lib/api";
import { date } from "@/lib/format";
import { useColors } from "@/lib/theme";

export default function Person() {
  const { userId } = useLocalSearchParams<{ userId: string }>(), view = useView<Profile>(`community/people/${userId}`), c = useColors(), { busy, run } = useAct(), [edit, setEdit] = useState(false), [bio, setBio] = useState("");
  const again = () => { stale("community?tab=following"); void view.load(); };
  const blocked = () => { stale("community"); stale("messages"); void view.load(); };
  return <><Feed grid path={`community?tab=all&by=${userId}`} empty="No posts yet." header={<Ready view={view}>{(p) => <View style={{ gap: 14 }}>
    <View style={[ui.row, { gap: 18 }]}><View style={{ padding: 3, borderRadius: 100, backgroundColor: c.brand }}><View style={{ padding: 3, borderRadius: 100, backgroundColor: c.bg }}><Avatar name={p.name} photo={p.photo} size={78} /></View></View><View style={[ui.row, { flex: 1 }]}>{([["posts", p.posts], ["followers", p.followers], ["following", p.following]] as const).map(([k, v]) => <View key={k} style={{ flex: 1, alignItems: "center" }}><T size="h2">{v}</T><Muted size="small" numberOfLines={1} maxFontSizeMultiplier={1.1}>{v === 1 ? k.replace(/s$/, "") : k}</Muted></View>)}</View></View>
    <View style={{ gap: 3 }}><View style={[ui.row, { gap: 8 }]}><T size="h2">{p.name}</T><Role role={p.role} /></View>{Boolean(p.bio) && <T>{p.bio}</T>}<Muted size="small">Joined {date(p.since)}</Muted></View>{p.paused && <Note tone="warn">Posting is paused for this person.</Note>}
    {p.isMe ? <Button kind="secondary" onPress={() => { setBio(p.bio); setEdit(true); }}>{p.bio ? "Edit your bio" : "Add a bio"}</Button> : <View style={[ui.row, { gap: 10 }]}><Button style={{ flex: 1 }} kind="secondary" onPress={() => router.push(`/messages/${p.id}` as never)}>Message</Button><Button style={{ flex: 1 }} kind={p.isFollowed ? "secondary" : "primary"} busy={busy} onPress={() => void run("follow", { id: p.id, on: !p.isFollowed }, again)}>{p.isFollowed ? "Following" : "Follow"}</Button></View>}
    {p.canModerate && !p.isMe && <Button kind="quiet" disabled={busy} onPress={() => (p.paused ? void run("pausePosting", { id: p.id, on: false }, again) : confirm("Pause their posting?", "They can still read and like posts. You can undo this any time.", "Pause posting", () => void run("pausePosting", { id: p.id, on: true }, again)))}>{p.paused ? "Allow posting again" : "Pause posting"}</Button>}
    {!p.isMe && <Button kind="quiet" disabled={busy} onPress={() => (p.blocked ? void run("setBlock", { id: p.id, on: false }, blocked) : confirm(`Block ${p.name}?`, "You won't see each other's posts or messages. They aren't told.", "Block", () => void run("setBlock", { id: p.id, on: true }, blocked)))}>{p.blocked ? "Unblock" : "Block"}</Button>}
  </View>}</Ready>} />
    <Sheet open={edit} onClose={() => setEdit(false)} title="Your bio"><Field label="A line or two about you" multiline value={bio} onChangeText={setBio} maxLength={160} autoFocus /><Button busy={busy} onPress={() => void run("saveBio", { bio }, () => { setEdit(false); again(); })}>Save</Button></Sheet></>;
}
