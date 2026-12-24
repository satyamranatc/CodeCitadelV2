import type { Metadata } from "next";
import { Companion } from "@/components/companion";
import { RoadArt } from "@/components/roadmap-art";
import { Empty, PageHeader } from "@/components/ui";
import { groqConfigured } from "@/lib/ai";
import { requirePageUser } from "@/lib/session";
import { inExam } from "@/server/community";

export const metadata: Metadata = { title: "Aethria" };

/** Aethria in person, for everybody who is signed in. `?topic=` opens a lesson on it, so any page can send somebody here. */
export default async function CompanionPage({ searchParams }: PageProps<"/companion">) {
  const user = await requirePageUser(), { topic } = await searchParams;
  if (await inExam(user)) return <><PageHeader title="Aethria" art={<RoadArt name="bubble" />} /><Empty title="Closed until your exam ends">Aethria is waiting outside, and is back as soon as you submit.</Empty></>;
  return <Companion firstName={user.name.split(/\s+/)[0] || "there"} brain={groqConfigured()} topic={typeof topic === "string" ? topic.trim().slice(0, 80) : ""} />;
}
