import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Avatar, Button, Card, Field, Muted, Page, T, ui, useAct } from "@/components/ui";
import { clearCache } from "@/lib/api";
import { useAuth, useMe } from "@/lib/auth";

export default function ProfileScreen() {
  const me = useMe(), { reload } = useAuth(), { busy, run } = useAct(), [name, setName] = useState(me.name), [cls, setCls] = useState(me.className);
  return <Page><Field label="Name" value={name} onChangeText={setName} maxLength={100} autoComplete="name" />{me.role === "student" && <Field label="Class or course" value={cls} onChangeText={setCls} maxLength={50} />}<Button busy={busy} disabled={!name.trim()} onPress={() => void run("updateProfile", { name, className: cls }, () => { void reload(); router.back(); })}>Save</Button>
    <Card style={{ gap: 14 }}><View style={[ui.row, { gap: 14 }]}><Avatar name={me.name} photo={me.photo} size={56} /><View style={{ flex: 1 }}><T weight="medium">Your photo</T><Muted size="small">{me.photoHidden ? "Hidden. Everyone sees your initials." : "From your Google account. Your class and community can see it."}</Muted></View></View><Button small kind="secondary" busy={busy} onPress={() => void run("hidePhoto", { hide: !me.photoHidden }, () => { clearCache(); void reload(); })}>{me.photoHidden ? "Show my photo" : "Hide my photo"}</Button>{me.photoHidden && <Muted size="small">Once shown, it comes back the next time you open the website.</Muted>}</Card>
    <Card style={{ gap: 4 }}><T weight="medium">{me.email}</T><Muted size="small">To change your email or account type, ask {me.role === "teacher" || me.role === "management" ? "the admin" : "The Prime Step"}.</Muted></Card></Page>;
}
