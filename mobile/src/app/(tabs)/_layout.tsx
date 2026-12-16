import type { Around } from "@api";
import { Tabs } from "expo-router/js-tabs";
import { ClipboardList, House, Layers, Menu, UsersRound } from "@/components/icons";
import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { peek, useView } from "@/lib/api";
import { font, useColors } from "@/lib/theme";

const TABS = [["index", "Home", House], ["classes", "Classes", Layers], ["exams", "Exams", ClipboardList], ["community", "Community", UsersRound], ["more", "More", Menu]] as const;
/** The icon gives a small hop when its tab opens. */
function Hop({ on, children }: { on: boolean; children: ReactNode }) {
  const s = useSharedValue(1), a = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  useEffect(() => { if (on) s.set(withSequence(withTiming(1.18, { duration: 90 }), withSpring(1, { duration: 320 }))); }, [on, s]);
  return <Animated.View style={a}>{children}</Animated.View>;
}
export default function TabLayout() {
  const c = useColors(), inset = useSafeAreaInsets(), near = useView<Around>("community/around", 120_000).data ?? peek<Around>("community/around"), news = near?.news || Boolean(near?.unread);
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.brandStrong, tabBarInactiveTintColor: c.muted, tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 }, tabBarStyle: { height: 58 + inset.bottom, paddingTop: 4, backgroundColor: c.surface, borderTopColor: c.line, elevation: 0 }, sceneStyle: { backgroundColor: c.bg } }}>
      {TABS.map(([name, title, Icon]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, focused }) => <Hop on={focused}><Icon size={24} color={String(color)} filled={focused} />{name === "community" && news && <View accessibilityLabel="New activity" style={{ position: "absolute", top: -2, right: -5, width: 9, height: 9, borderRadius: 9, backgroundColor: c.danger }} />}</Hop> }} />)}
    </Tabs>
  );
}
