import Constants from "expo-constants";
import { router } from "expo-router";
import { Award, Check, Flag, Globe, LogOut, Moon, Smartphone, Sun, Trophy, UserRound, UsersRound, type Icon } from "@/components/icons";
import { View } from "react-native";
import { Avatar, Card, confirm, List, Muted, Page, Press, Row, Section, T, ui, Wordmark } from "@/components/ui";
import { useAuth, useMe } from "@/lib/auth";
import { openWeb } from "@/lib/go";
import { setLook, useColors, useLook, type Look } from "@/lib/theme";

const LOOKS: [Look, string, Icon][] = [["light", "Light", Sun], ["dark", "Dark", Moon], ["phone", "Same as phone", Smartphone]];

export default function More() {
  const me = useMe(), { signOut } = useAuth(), c = useColors(), look = useLook(), staff = me.role !== "student";
  const lead = (Icon: Icon, bad?: boolean) => <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: bad ? c.dangerSoft : c.brandSoft, alignItems: "center", justifyContent: "center" }}><Icon size={20} color={bad ? c.danger : c.brandStrong} /></View>;
  return (
    <Page top title="More">
      <Press label="Your community profile" onPress={() => router.push(`/community/people/${me.id}`)}><Card style={[ui.row, { gap: 16 }]}><Avatar name={me.name} size={60} /><View style={{ flex: 1 }}><T size="h2">{me.name}</T><Muted numberOfLines={1}>{me.email}</Muted>{!staff && Boolean(me.rollNumber) && <Muted size="small">Roll number {me.rollNumber}</Muted>}</View></Card></Press>
      <List>{[!staff && <Row key="r" lead={lead(Award)} title="Report card" onPress={() => router.push("/results")} />, <Row key="l" lead={lead(Trophy)} title="Leaderboard" onPress={() => router.push("/leaderboard")} />, staff && <Row key="m" lead={lead(Flag)} title="Reported posts" onPress={() => router.push("/community/reports")} />, <Row key="p" lead={lead(UsersRound)} title="Community profile" onPress={() => router.push(`/community/people/${me.id}`)} />, <Row key="d" lead={lead(UserRound)} title="Your details" onPress={() => router.push("/profile")} />]}</List>
      <Section title="Colours"><View accessibilityRole="radiogroup" style={[ui.row, { gap: 10, alignItems: "stretch" }]}>{LOOKS.map(([k, name, Icon]) => { const on = look === k; return <Press key={k} role="radio" selected={on} buzz label={name} onPress={() => setLook(k)} style={{ flex: 1, minHeight: 92, alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 18, borderWidth: on ? 2 : 1, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brandSoft : c.surface, padding: 8 }}><Icon size={25} filled={on} color={on ? c.brandStrong : c.muted} /><T size="small" center weight={on ? "semi" : "medium"} color={on ? c.brandStrong : c.ink} maxFontSizeMultiplier={1.2}>{name}</T>{on && <View style={{ position: "absolute", top: 6, right: 6 }}><Check size={18} filled color={c.brand} /></View>}</Press>; })}</View></Section>
      <List>{[<Row key="w" lead={lead(Globe)} title="Open the website" sub={staff ? "Create exams, classes and syllabuses" : undefined} onPress={() => void openWeb("/dashboard")} />, <Row key="s" lead={lead(LogOut, true)} title="Sign out" chevron={false} onPress={() => confirm("Sign out?", "Your classes and answers stay safe in your account.", "Sign out", () => void signOut())} />]}</List>
      <View style={{ alignItems: "center", gap: 8 }}><Wordmark height={16} color={c.muted} dot={c.muted} /><Muted size="small">Version {Constants.expoConfig?.version}</Muted></View>
    </Page>
  );
}
