import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BattleRoom } from "@/components/battle-room";
import { battleQuestions, battleView, mayBattle } from "@/server/battle";
import { openLabs } from "@/server/labs";
export const metadata: Metadata = { title: "Battle" };

export default async function BattleRoomPage({ params }: PageProps<"/problems/battle/[id]">) {
  const user = await openLabs(), { id } = await params;
  if (!user || !mayBattle(user)) redirect("/problems");
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const b = await battleView(user, id);
  if (!b || b === "same") notFound();
  return <BattleRoom key={id} first={b} questions={battleQuestions(b.items)} />;
}
