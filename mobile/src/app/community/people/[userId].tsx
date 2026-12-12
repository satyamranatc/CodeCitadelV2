import type { Profile } from "@api";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Feed, Role } from "@/components/posts";
import { Avatar, Button, Card, confirm, Field, Muted, Note, Ready, Sheet, T, ui, useAct } from "@/components/ui";
import { stale, useView } from "@/lib/api";
import { date } from "@/lib/format";

export default function Person() {
  const { userId } = useLocalSearchParams<{ userId: string }>(), view = useView<Profile>(`community/people/${userId}`), { busy, run } = useAct(), [edit, setEdit] = useState(false), [bio, setBio] = useState("");
  const again = () => { stale("community?tab=following"); void view.load(); };
  return <><Feed path={`community?tab=all&by=${userId}`} empty="No posts yet." header={<Ready view={view}>{(p) => <Card style={{ gap: 16 }}>
    <View style={[ui.row, { gap: 16 }]}><Avatar name={p.name} size={72} /><View style={{ flex: 1, gap: 4 }}><T size="h2">{p.name}</T><Role role={p.role} /><Muted size="small">Here since {date(p.since)}</Muted></View></View>
    {Boolean(p.bio) && <T>{p.bio}</T>}{p.paused && <Note tone="warn">Posting is paused for this person.</Note>}
    <View style={ui.row}>{([["Posts", p.posts], ["Followers", p.followers], ["Following", p.following]] as const).map(([k, v]) => <View key={k} style={{ flex: 1 }}><T size="h2">{v}</T><Muted size="small">{k}</Muted></View>)}</View>
    {p.isMe ? <Button kind="secondary" onPress={() => { setBio(p.bio); setEdit(true); }}>{p.bio ? "Edit your bio" : "Add a bio"}</Button> : <Button kind={p.isFollowed ? "secondary" : "primary"} busy={busy} onPress={() => void run("follow", { id: p.id, on: !p.isFollowed }, again)}>{p.isFollowed ? "Following" : "Follow"}</Button>}
    {p.canModerate && !p.isMe && <Button kind="quiet" disabled={busy} onPress={() => (p.paused ? void run("pausePosting", { id: p.id, on: false }, again) : confirm("Pause their posting?", "They can still read and like posts. You can undo this any time.", "Pause posting", () => void run("pausePosting", { id: p.id, on: true }, again)))}>{p.paused ? "Allow posting again" : "Pause posting"}</Button>}
  </Card>}</Ready>} />
    <Sheet open={edit} onClose={() => setEdit(false)} title="Your bio"><Field label="A line or two about you" multiline value={bio} onChangeText={setBio} maxLength={160} autoFocus /><Button busy={busy} onPress={() => void run("saveBio", { bio }, () => { setEdit(false); again(); })}>Save</Button></Sheet></>;
}
