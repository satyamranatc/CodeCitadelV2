import Constants from "expo-constants";
import { router } from "expo-router";
import { Award, Flag, Globe, LogOut, Trophy, UserRound, UsersRound, type LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import { Avatar, Card, confirm, List, Muted, Page, Press, Row, T, ui } from "@/components/ui";
import { useAuth, useMe } from "@/lib/auth";
import { openWeb } from "@/lib/go";
import { useColors } from "@/lib/theme";

export default function More() {
  const me = useMe(), { signOut } = useAuth(), c = useColors(), staff = me.role !== "student";
  const lead = (Icon: LucideIcon, bad?: boolean) => <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: bad ? c.dangerSoft : c.brandSoft, alignItems: "center", justifyContent: "center" }}><Icon size={20} color={bad ? c.danger : c.brandStrong} /></View>;
  return (
    <Page top title="More">
      <Press label="Your community profile" onPress={() => router.push(`/community/people/${me.id}`)}><Card style={[ui.row, { gap: 16 }]}><Avatar name={me.name} size={60} /><View style={{ flex: 1 }}><T size="h2">{me.name}</T><Muted numberOfLines={1}>{me.email}</Muted>{!staff && Boolean(me.rollNumber) && <Muted size="small">Roll number {me.rollNumber}</Muted>}</View></Card></Press>
      <List>{[!staff && <Row key="r" lead={lead(Award)} title="Your results" onPress={() => router.push("/results")} />, <Row key="l" lead={lead(Trophy)} title="Leaderboard" onPress={() => router.push("/leaderboard")} />, staff && <Row key="m" lead={lead(Flag)} title="Reported posts" onPress={() => router.push("/community/reports")} />, <Row key="p" lead={lead(UsersRound)} title="Community profile" onPress={() => router.push(`/community/people/${me.id}`)} />, <Row key="d" lead={lead(UserRound)} title="Your details" onPress={() => router.push("/profile")} />]}</List>
      <List>{[<Row key="w" lead={lead(Globe)} title="Open the website" sub={staff ? "Create exams, classes and syllabuses" : undefined} onPress={() => void openWeb("/dashboard")} />, <Row key="s" lead={lead(LogOut, true)} title="Sign out" chevron={false} onPress={() => confirm("Sign out?", "Your classes and answers stay safe in your account.", "Sign out", () => void signOut())} />]}</List>
      <Muted center size="small">CodeCitadel {Constants.expoConfig?.version}</Muted>
    </Page>
  );
}
