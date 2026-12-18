import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Button, T, Wordmark } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { openWeb } from "@/lib/go";

const LINK = { textDecorationLine: "underline" } as const;
const TOWERS = [18, 26, 22, 38, 46, 42, 58, 70, 88];
export default function SignIn() {
  const { signIn } = useAuth(), inset = useSafeAreaInsets(), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const start = async () => { setBusy(true); setError(""); setError(await signIn().catch(() => "Sign-in couldn't open. Try again.")); setBusy(false); };
  return (
    <View style={{ flex: 1, backgroundColor: "#4338ca", padding: 24, paddingTop: inset.top + 32, paddingBottom: inset.bottom + 24, justifyContent: "space-between" }}>
      <Svg width="100%" height="100%" viewBox="0 0 180 130" preserveAspectRatio="xMidYMax slice" style={[StyleSheet.absoluteFill, { opacity: 0.9 }]}>{TOWERS.map((h, i) => <Path key={i} d={`M${i * 20} 140V${118 - h}h6v5h8v-5h6V140z`} fill="#fff" fillOpacity={0.05 + i * 0.012} />)}</Svg>
      <Wordmark height={25} color="#fff" dot="#a5b4fc" />
      <Animated.View entering={Platform.OS === "web" ? undefined : FadeInUp.duration(450)} style={{ gap: 14 }}>
        <T size="big" color="#fff">Your classes, exams and community, in your pocket</T>
        <T size="lead" color="#e0e7ff">For students and teachers of The Prime Step.</T>
        {Boolean(error) && <View accessibilityRole="alert" style={{ backgroundColor: "#fff1f2", borderRadius: 14, padding: 14 }}><T color="#be123c">{error}</T></View>}
        <Button kind="light" busy={busy} onPress={() => void start()} style={{ marginTop: 14, minHeight: 54 }}>Sign in or create account</Button>
        <T center size="small" color="#e0e7ff">By signing in, you agree to the <T size="small" color="#fff" style={LINK} accessibilityRole="link" onPress={() => void openWeb("/terms")}>terms and community rules</T> and the <T size="small" color="#fff" style={LINK} accessibilityRole="link" onPress={() => void openWeb("/privacy")}>privacy policy</T>.</T>
      </Animated.View>
    </View>
  );
}
