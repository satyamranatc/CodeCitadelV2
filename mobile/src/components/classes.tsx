import type { ClassCard } from "@api";
import { router } from "expo-router";
import { Plus, UsersRound } from "./icons";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { initials } from "@/lib/format";
import { colorOf, useColors } from "@/lib/theme";
import { Button, Card, Cover, Field, Meter, Muted, Press, Sheet, T, ui, useAct } from "./ui";

export function LiveDot({ color = "#e11d48" }: { color?: string }) { return <View style={{ width: 9, height: 9, borderRadius: 9, backgroundColor: color }} />; }
export function ClassTile({ c: k, staff }: { c: ClassCard; staff: boolean }) {
  const c = useColors();
  return (
    <Press onPress={() => router.push({ pathname: "/classes/[id]", params: { id: k.id, ...(k.live ? { tab: "live" } : {}) } })} label={`${k.name}${k.live ? ", live now" : ""}`}>
      <Card pad={false}>
        <Cover id={k.id} style={{ borderRadius: 0, minHeight: 112, justifyContent: "flex-end", padding: 18 }}>{k.live && <View style={[ui.row, { position: "absolute", top: 14, left: 14, gap: 7, backgroundColor: "#fff", borderRadius: 20, paddingHorizontal: 11, paddingVertical: 4 }]}><LiveDot /><T size="small" weight="semi" color="#be123c">Live now</T></View>}<T size="h2" color="#fff">{k.name}</T></Cover>
        <View style={[ui.row, { padding: 16, gap: 12 }]}><View style={{ flex: 1 }}><T weight="medium">{staff ? k.subject || "No syllabus yet" : k.teacher}</T><Muted size="small">{[staff ? "" : k.subject, k.section, k.room && `Room ${k.room}`].filter(Boolean).join(", ")}</Muted></View><UsersRound size={17} color={colorOf(k.id) && c.muted} /><Muted>{k.students}</Muted></View>
        {k.plan && <View style={{ borderTopWidth: 1, borderColor: c.line, padding: 16, paddingTop: 12, gap: 8 }}><View style={[ui.row, { gap: 12 }]}><T size="small" numberOfLines={1} style={{ flex: 1 }}>{k.plan.next ? `Next: ${k.plan.next}` : "Syllabus complete"}</T><Muted size="small">{k.plan.done} of {k.plan.total}</Muted></View><Meter value={(k.plan.done / Math.max(1, k.plan.total)) * 100} /></View>}
      </Card>
    </Press>
  );
}
/** Classes as a row of circles. A live one has a red ring and opens the live class. */
export function ClassRow({ classes, onJoin }: { classes: ClassCard[]; onJoin: () => void }) {
  const c = useColors(), round = { width: 68, height: 68, borderRadius: 68, alignItems: "center", justifyContent: "center" } as const;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Your classes" style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}>
    {[...classes].sort((a, b) => Number(b.live) - Number(a.live)).map((k) => <Press key={k.id} label={`${k.name}${k.live ? ", live now" : ""}`} onPress={() => router.push({ pathname: "/classes/[id]", params: { id: k.id, ...(k.live ? { tab: "live" } : {}) } })} style={{ width: 78, alignItems: "center", gap: 6 }}><View style={{ padding: 3, borderRadius: 80, backgroundColor: k.live ? c.danger : c.line }}><View style={{ padding: 3, borderRadius: 80, backgroundColor: c.bg }}><View style={[round, { backgroundColor: colorOf(k.id) }]}><T size="h2" color="#fff" allowFontScaling={false}>{initials(k.name)}</T></View></View></View>{k.live && <View style={{ position: "absolute", top: 64, backgroundColor: c.danger, borderRadius: 6, paddingHorizontal: 6 }}><T size="small" weight="semi" color={c.bg} allowFontScaling={false}>Live</T></View>}<T size="small" center numberOfLines={2} maxFontSizeMultiplier={1.2}>{k.name}</T></Press>)}
    <Press label="Join a class" onPress={onJoin} style={{ width: 78, alignItems: "center", gap: 6 }}><View style={{ padding: 6 }}><View style={[round, { borderWidth: 1.5, borderStyle: "dashed", borderColor: c.lineStrong }]}><Plus size={24} color={c.brandStrong} /></View></View><T size="small" center>Join a class</T></Press>
  </ScrollView>;
}
export function JoinClass({ onDone, open, onClose }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [code, setCode] = useState(""), { busy, run } = useAct();
  const join = () => void run<{ id: string }>("joinClass", { code }, (d) => { setCode(""); onClose(); onDone(); if (d) router.push(`/classes/${d.id}`); });
  return <Sheet open={open} onClose={onClose} title="Join a class"><Muted>Your teacher has a short code for each class.</Muted><Field label="Class code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} autoFocus maxLength={12} onSubmitEditing={join} returnKeyType="join" style={{ fontSize: 22, letterSpacing: 4 }} /><Button busy={busy} disabled={!code.trim()} onPress={join}>Join class</Button></Sheet>;
}
