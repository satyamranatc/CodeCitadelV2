import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BattleLobby } from "@/components/battle-lobby";
import { RoadArt } from "@/components/roadmap-art";
import { Avatar, Badge, List, PageHeader, Row, Section } from "@/components/ui";
import { KINDS } from "@/lib/battle";
import { fmtDay } from "@/lib/format";
import { lobby, mayBattle, pastBattles } from "@/server/battle";
import { battleMenu } from "@/server/battle-menu";
import { openLabs } from "@/server/labs";
import { isLocked } from "@/server/unlock";
export const metadata: Metadata = { title: "Battle" };

export default async function BattlePage() {
  const user = await openLabs();
  if (!mayBattle(user) || (await isLocked(user))) redirect("/problems");
  const [first, past, menu] = await Promise.all([lobby(user), pastBattles(user), battleMenu(user.id)]);
  return (
    <>
      <PageHeader title="Battle" art={<RoadArt name="trophy" />} lead="You and one other person get the same questions at the same moment. Whoever solves more wins, and what you solve counts in Practice too." />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <BattleLobby first={first} menu={menu} />
        <Section title="Your battles">
          {past.played ? <><p className="mb-3 text-muted"><span className="num text-2xl font-semibold text-ink">{past.won}</span> won of {past.played}</p>
            <List>{past.rows.map((r) => <Row key={r.id} href={`/problems/battle/${r.id}`} lead={<Avatar name={r.who.name} photo={r.who.photo} className="size-9 text-sm" />} title={r.who.name} sub={`${r.about?.name ?? KINDS[r.kind].name}, ${r.mine} to ${r.theirs}, ${fmtDay(r.at)}`} end={<Badge tone={r.result === "won" ? "brand" : r.result === "draw" ? "gold" : "neutral"}>{r.result === "won" ? "Won" : r.result === "draw" ? "Draw" : "Lost"}</Badge>} />)}</List></>
            : <p className="text-muted">Your first battle shows up here.</p>}
        </Section>
      </div>
    </>
  );
}
