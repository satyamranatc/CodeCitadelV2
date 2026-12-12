import type { ClassCard } from "@api";
import { router } from "expo-router";
import { UsersRound } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { colorOf, useColors } from "@/lib/theme";
import { Button, Card, Cover, Field, Muted, Press, Sheet, T, ui, useAct } from "./ui";

export function LiveDot({ color = "#e11d48" }: { color?: string }) { return <View style={{ width: 9, height: 9, borderRadius: 9, backgroundColor: color }} />; }
export function ClassTile({ c: k, staff }: { c: ClassCard; staff: boolean }) {
  const c = useColors();
  return (
    <Press onPress={() => router.push({ pathname: "/classes/[id]", params: { id: k.id, ...(k.live ? { tab: "live" } : {}) } })} label={`${k.name}${k.live ? ", live now" : ""}`}>
      <Card pad={false}>
        <Cover id={k.id} style={{ borderRadius: 0, minHeight: 112, justifyContent: "flex-end", padding: 18 }}>{k.live && <View style={[ui.row, { position: "absolute", top: 14, left: 14, gap: 7, backgroundColor: "#fff", borderRadius: 20, paddingHorizontal: 11, paddingVertical: 4 }]}><LiveDot /><T size="small" weight="semi" color="#be123c">Live now</T></View>}<T size="h2" color="#fff">{k.name}</T></Cover>
        <View style={[ui.row, { padding: 16, gap: 12 }]}><View style={{ flex: 1 }}><T weight="medium">{staff ? k.subject || "No syllabus yet" : k.teacher}</T><Muted size="small">{[staff ? "" : k.subject, k.section, k.room && `Room ${k.room}`].filter(Boolean).join(", ")}</Muted></View><UsersRound size={17} color={colorOf(k.id) && c.muted} /><Muted>{k.students}</Muted></View>
      </Card>
    </Press>
  );
}
export function JoinClass({ onDone, open, onClose }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [code, setCode] = useState(""), { busy, run } = useAct();
  const join = () => void run<{ id: string }>("joinClass", { code }, (d) => { setCode(""); onClose(); onDone(); if (d) router.push(`/classes/${d.id}`); });
  return <Sheet open={open} onClose={onClose} title="Join a class"><Muted>Your teacher has a short code for each class.</Muted><Field label="Class code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} autoFocus maxLength={12} onSubmitEditing={join} returnKeyType="join" style={{ fontSize: 22, letterSpacing: 4 }} /><Button busy={busy} disabled={!code.trim()} onPress={join}>Join class</Button></Sheet>;
}
