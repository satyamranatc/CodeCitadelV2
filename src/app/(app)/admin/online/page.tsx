import type { Metadata } from "next";
import { OnlineBoard } from "@/components/online-board";
import { RoadArt } from "@/components/roadmap-art";
import { PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { whoIsOnline } from "@/server/presence";

export const metadata: Metadata = { title: "Who is online" };

/** For The Architect: everybody who is here right now, and what they are doing. */
export default async function OnlinePage() {
  await requirePageUser("admin");
  await connectDb();
  return <><PageHeader title="Who is online" art={<RoadArt name="server" />} lead="Everyone on CodeCitadel right now, and what they are doing. It keeps itself up to date." /><OnlineBoard first={await whoIsOnline()} /></>;
}
