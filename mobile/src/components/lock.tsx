import { router, useFocusEffect } from "expo-router";
import { useCallback, type ReactNode } from "react";
import { View } from "react-native";
import { useAuth, useMe } from "@/lib/auth";
import { useColors } from "@/lib/theme";
import { Button, Card, Muted, Page, T } from "./ui";

/** Practice tools stay open for 56 hours after every post. The server keeps the rule and sends the words, so the app and the website always say the same. */
export function Open({ tool, children }: { tool: string; children: ReactNode }) {
  const { unlock: u } = useMe(), { reload } = useAuth(), c = useColors(), closed = Boolean(u);
  // Coming back from writing a post, the answer may have changed.
  useFocusEffect(useCallback(() => { if (closed) void reload(); }, [closed, reload]));
  if (!u) return children;
  return <Page><Card style={{ alignItems: "center", gap: 14, paddingVertical: 32 }}>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 104, height: 104, borderRadius: 104, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center" }}><T allowFontScaling={false} style={{ fontSize: 50, lineHeight: 66 }}>{u.face}</T></View>
    <T size="h2" center>{u.title.replace("{tool}", tool)}</T>
    <Muted center>{u.text.replace("{tool}", tool)}</Muted>
    {!u.paused && <>
      <T weight="medium" center>{u.offer}</T>
      <Button onPress={() => router.push("/community/new")} style={{ alignSelf: "stretch" }}>Post something</Button>
      <Muted center size="small">{u.rule}</Muted>
    </>}
    <Muted center size="small">Your classes, live class and exams are always open.</Muted>
  </Card></Page>;
}
