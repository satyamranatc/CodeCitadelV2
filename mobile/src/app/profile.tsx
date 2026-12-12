import { router } from "expo-router";
import { useState } from "react";
import { Button, Card, Field, Muted, Page, T, useAct } from "@/components/ui";
import { useAuth, useMe } from "@/lib/auth";

export default function ProfileScreen() {
  const me = useMe(), { reload } = useAuth(), { busy, run } = useAct(), [name, setName] = useState(me.name), [cls, setCls] = useState(me.className);
  return <Page><Field label="Name" value={name} onChangeText={setName} maxLength={100} autoComplete="name" />{me.role === "student" && <Field label="Class or course" value={cls} onChangeText={setCls} maxLength={50} />}<Button busy={busy} disabled={!name.trim()} onPress={() => void run("updateProfile", { name, className: cls }, () => { void reload(); router.back(); })}>Save</Button>
    <Card style={{ gap: 4 }}><T weight="medium">{me.email}</T><Muted size="small">To change your email or account type, ask The Prime Step.</Muted></Card></Page>;
}
