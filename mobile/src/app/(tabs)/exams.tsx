import type { ExamPhase, ExamRow } from "@api";
import { router } from "expo-router";
import { Badge, Button, DateTile, Empty, List, Page, Ready, Row, Section } from "@/components/ui";
import { useView } from "@/lib/api";
import { learns, useMe } from "@/lib/auth";
import { dateTime, plural } from "@/lib/format";
import { openWeb } from "@/lib/go";

const GROUPS: [ExamPhase, string][] = [["open", "Open now"], ["upcoming", "Coming up"], ["draft", "Drafts"], ["closed", "Finished"]];
const when = (e: ExamRow) => (e.phase === "upcoming" ? `Opens ${dateTime(e.starts)}` : e.phase === "open" ? (e.ends ? `Closes ${dateTime(e.ends)}` : "No closing time") : e.phase === "closed" ? `Closed ${dateTime(e.ends ?? e.starts)}` : "Only you can see it");
export default function Exams() {
  const view = useView<ExamRow[]>("exams", 60_000), staff = !learns(useMe().role);
  return (
    <Page top view={view} title="Exams" end={staff ? null : <Button small kind="secondary" onPress={() => router.push("/results")}>Report card</Button>}>
      <Ready view={view}>{(list) => list.length ? GROUPS.map(([phase, title]) => { const own = list.filter((e) => e.phase === phase); return own.length > 0 && <Section key={phase} title={title}><List>{own.map((e) => <Row key={e.id} lead={<DateTile at={e.starts} strong={phase === "open"} />} title={e.title} sub={`${plural(e.questions, "question")}, ${e.minutes} minutes\n${when(e)}`} end={e.tag ? <Badge tone={e.tone}>{e.tag}</Badge> : null} chevron={!e.tag} onPress={() => router.push(`/exams/${e.id}`)} />)}</List></Section>; })
        : staff ? <Empty title="No exams yet" action={<Button onPress={() => void openWeb("/exams/new")}>Create on the website</Button>}>Write the questions on the website, then follow the exam from here.</Empty> : <Empty title="No exams yet">Exams from your classes will appear here.</Empty>}</Ready>
    </Page>
  );
}
