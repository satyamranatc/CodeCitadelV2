import { AnekLatin_400Regular, AnekLatin_500Medium, AnekLatin_600SemiBold, AnekLatin_700Bold, useFonts } from "@expo-google-fonts/anek-latin";
import { SplineSansMono_400Regular } from "@expo-google-fonts/spline-sans-mono";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { RollCall } from "@/components/roll";
import { TelegramAsk } from "@/components/telegram";
import { Button, Empty, ToastProvider } from "@/components/ui";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ReminderLink } from "@/lib/reminders";
import { font, useColors, useDark } from "@/lib/theme";

void SplashScreen.preventAutoHideAsync();

export default function Root() {
  const [fonts, failed] = useFonts({ AnekLatin_400Regular, AnekLatin_500Medium, AnekLatin_600SemiBold, AnekLatin_700Bold, SplineSansMono_400Regular });
  if (!fonts && !failed) return null;
  return <SafeAreaProvider><ToastProvider><AuthProvider><Screens /></AuthProvider></ToastProvider></SafeAreaProvider>;
}

function Screens() {
  const { state, reload } = useAuth(), c = useColors(), dark = useDark(), base = dark ? DarkTheme : DefaultTheme;
  useEffect(() => { if (state.phase !== "loading") void SplashScreen.hideAsync(); }, [state.phase]);
  if (state.phase === "loading") return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  if (state.phase === "offline") return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: "center", padding: 16 }}><Empty title="You're offline" action={<Button onPress={() => void reload()}>Try again</Button>}>Connect to the internet to open your classes.</Empty></View>;
  const me = state.phase === "in" ? state.me : null, ready = Boolean(me?.role && me.approved);
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, primary: c.brand, background: c.bg, card: c.surface, text: c.ink, border: c.line } }}>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerTitleStyle: { fontFamily: font.semi, fontSize: 17, color: c.ink }, headerShadowVisible: false, headerStyle: { backgroundColor: c.bg }, headerTintColor: c.brandStrong, headerBackButtonDisplayMode: "minimal", contentStyle: { backgroundColor: c.bg }, title: "" }}>
        <Stack.Protected guard={ready}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="classes/[id]/index" />
          <Stack.Screen name="classes/[id]/classwork/[workId]" />
          <Stack.Screen name="exams/[id]/index" />
          <Stack.Screen name="exams/[id]/take" options={{ headerShown: false, gestureEnabled: false, animation: "fade" }} />
          <Stack.Screen name="attempts/[id]" options={{ title: "Result" }} />
          <Stack.Screen name="results" options={{ title: "Report card" }} />
          <Stack.Screen name="timetable" options={{ title: "Timetable" }} />
          <Stack.Screen name="practice" options={{ title: "Practice" }} />
          <Stack.Screen name="news" options={{ title: "Tech news" }} />
          <Stack.Screen name="labs" options={{ title: "Labs" }} />
          <Stack.Screen name="leaderboard" options={{ title: "Leaderboard" }} />
          <Stack.Screen name="profile" options={{ title: "Your details" }} />
          <Stack.Screen name="learn/index" />
          <Stack.Screen name="learn/[id]/index" />
          <Stack.Screen name="learn/[id]/[lesson]" />
          <Stack.Screen name="messages/index" options={{ title: "Messages" }} />
          <Stack.Screen name="messages/[id]" />
          <Stack.Screen name="community/[postId]" options={{ title: "Post" }} />
          <Stack.Screen name="community/people/[userId]" options={{ title: "Profile" }} />
          <Stack.Screen name="community/activity" options={{ title: "Activity" }} />
          <Stack.Screen name="community/reports" options={{ title: "Reported posts" }} />
          <Stack.Screen name="community/new" options={{ title: "New post", presentation: "modal" }} />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(me) && !ready}><Stack.Screen name="welcome" options={{ headerShown: false }} /></Stack.Protected>
        <Stack.Protected guard={!me}><Stack.Screen name="sign-in" options={{ headerShown: false, animation: "fade" }} /></Stack.Protected>
      </Stack>
      {ready && <ReminderLink />}
      {ready && me?.role === "student" && <TelegramAsk />}
      {ready && (me?.role === "student" || me?.role === "tester") && <RollCall />}
    </ThemeProvider>
  );
}
