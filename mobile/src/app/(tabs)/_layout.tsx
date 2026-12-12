import type { Around } from "@api";
import { Tabs } from "expo-router/js-tabs";
import { ClipboardList, House, Layers, Menu, UsersRound } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { peek, useView } from "@/lib/api";
import { font, useColors } from "@/lib/theme";

const TABS = [["index", "Home", House], ["classes", "Classes", Layers], ["exams", "Exams", ClipboardList], ["community", "Community", UsersRound], ["more", "More", Menu]] as const;
export default function TabLayout() {
  const c = useColors(), inset = useSafeAreaInsets(), news = useView<Around>("community/around", 120_000).data?.news ?? peek<Around>("community/around")?.news;
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.brandStrong, tabBarInactiveTintColor: c.muted, tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 }, tabBarStyle: { height: 58 + inset.bottom, paddingTop: 4, backgroundColor: c.surface, borderTopColor: c.line, elevation: 0 }, sceneStyle: { backgroundColor: c.bg } }}>
      {TABS.map(([name, title, Icon]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, focused }) => <View><Icon size={23} color={color} strokeWidth={focused ? 2.4 : 2} />{name === "community" && news && <View accessibilityLabel="New activity" style={{ position: "absolute", top: -2, right: -5, width: 9, height: 9, borderRadius: 9, backgroundColor: c.danger }} />}</View> }} />)}
    </Tabs>
  );
}
