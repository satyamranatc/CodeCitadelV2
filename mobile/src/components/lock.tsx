import { router, useFocusEffect } from "expo-router";
import { useCallback, type ReactNode } from "react";
import { View } from "react-native";
import { useAuth, useMe } from "@/lib/auth";
import { useColors } from "@/lib/theme";
import { Check } from "./icons";
import { Button, Card, Muted, Page, T, ui } from "./ui";

/** Practice tools open for students who post three times a week. The server keeps the rule; this explains it kindly. */
export function Open({ tool, children }: { tool: string; children: ReactNode }) {
  const { unlock: u } = useMe(), { reload } = useAuth(), c = useColors(), closed = Boolean(u);
  // Coming back from writing a post, the answer may have changed.
  useFocusEffect(useCallback(() => { if (closed) void reload(); }, [closed, reload]));
  if (!u) return children;
  return <Page><Card style={{ alignItems: "center", gap: 14, paddingVertical: 32 }}>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 104, height: 104, borderRadius: 104, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center" }}><T allowFontScaling={false} style={{ fontSize: 50, lineHeight: 66 }}>{u.face}</T></View>
    <T size="h2" center>{u.title.replace("{tool}", tool)}</T>
    <Muted center>{u.paused ? "A teacher has paused your posting. Talk to them, and once you can post again this opens too." : u.text.replace("{tool}", tool)}</Muted>
    <View accessible accessibilityLabel={`${u.done} of ${u.goal} posts this week`} style={[ui.row, { gap: 12 }]}>{Array.from({ length: u.goal }, (_, i) => <View key={i} style={{ width: 40, height: 40, borderRadius: 40, borderWidth: 2, borderColor: i < u.done ? c.brand : c.line, backgroundColor: i < u.done ? c.brand : undefined, alignItems: "center", justifyContent: "center" }}>{i < u.done ? <Check size={20} color={c.onBrand} /> : <T weight="semi" color={c.muted}>{i + 1}</T>}</View>)}</View>
    <Muted center size="small">Your first week is free. After that, three posts a week keep it all open: by Tuesday, by Thursday and by Sunday. Posting ahead counts.</Muted>
    {!u.paused && <Button onPress={() => router.push("/community/new")} style={{ alignSelf: "stretch" }}>Post something</Button>}
    <Muted center size="small">Your classes, live class and exams are always open.</Muted>
  </Card></Page>;
}
