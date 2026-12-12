import { GraduationCap, Presentation } from "lucide-react-native";
import { View } from "react-native";
import { Button, Card, confirm, Page, Press, T, Muted, ui, useAct } from "@/components/ui";
import { useAuth, useMe } from "@/lib/auth";
import { useColors } from "@/lib/theme";

/** The first visit: choose an account type once, or wait for the institute to approve a teacher. */
export default function Welcome() {
  const me = useMe(), { reload, signOut } = useAuth(), { run, busy } = useAct(), c = useColors();
  const pick = (role: "student" | "teacher") => confirm(`Join as a ${role}?`, "You can't change this later yourself.", "Continue", () => void run("pickRole", { role }, () => void reload()), false);
  return me.role ? (
    <Page top title="Waiting for approval" lead="The Prime Step checks every new teacher account. You'll be able to create classes as soon as yours is approved."><Button onPress={() => void reload()}>Check again</Button><Button kind="quiet" onPress={() => void signOut()}>Sign out</Button></Page>
  ) : (
    <Page top title={`Welcome, ${me.name.split(" ")[0]}`} lead="How will you use CodeCitadel?">
      <View style={{ gap: 12 }}>{([["student", "I'm a student", "Join classes, take exams and see your results.", GraduationCap], ["teacher", "I'm a teacher", "Run classes and exams. The institute approves new teachers.", Presentation]] as const).map(([role, title, text, Icon]) => <Press key={role} disabled={busy} onPress={() => pick(role)} label={title}><Card style={[ui.row, { gap: 16 }]}><View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center" }}><Icon size={26} color={c.brandStrong} /></View><View style={{ flex: 1 }}><T size="h3">{title}</T><Muted>{text}</Muted></View></Card></Press>)}</View>
      <Button kind="quiet" onPress={() => void signOut()}>Use another account</Button>
    </Page>
  );
}
