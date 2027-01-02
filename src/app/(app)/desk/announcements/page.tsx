import type { Metadata } from "next";
import { BulletinItem } from "@/components/bulletin-form";
import { DeskHead } from "@/components/desk";
import { Plus } from "@/components/icons";
import { Empty, LinkButton, List, Section } from "@/components/ui";
import type { Phase } from "@/lib/bulletins";
import { connectDb } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { activeStudents, bulletinRows } from "@/server/bulletins";

export const metadata: Metadata = { title: "Announcements" };
const GROUPS: [Phase, string][] = [["live", "On every student’s Home now"], ["planned", "Scheduled"], ["over", "Ended"]];

export default async function DeskAnnouncements() {
  const user = await requirePagePermission("announcements:institute");
  await connectDb();
  const [rows, students] = await Promise.all([bulletinRows(user), activeStudents()]), add = <LinkButton href="/desk/announcements/new"><Plus aria-hidden />New announcement</LinkButton>;
  return (
    <>
      <DeskHead user={user} lead="Every student sees these at the top of their home page, for as long as you choose.">{rows.length > 0 && add}</DeskHead>
      {rows.length ? <div className="max-w-4xl space-y-10">{GROUPS.map(([phase, title]) => { const list = rows.filter((b) => b.phase === phase); return list.length > 0 && <Section key={phase} title={<>{title} <span className="num font-normal text-muted">{list.length}</span></>}><List>{(phase === "over" ? list : list.sort((a, b) => (phase === "planned" ? a.from.localeCompare(b.from) : b.from.localeCompare(a.from)))).map((b) => <BulletinItem key={`${b.id}:${b.phase}`} b={b} students={students} />)}</List></Section>; })}</div>
        : <Empty title="Nothing announced yet" action={add}>Share a holiday, an event or news with every student at once. It goes away by itself when its time is over.</Empty>}
    </>
  );
}
