import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReactPlay } from "@/components/react-play";
import { openLabs } from "@/server/labs";
import { isLocked } from "@/server/unlock";
export const metadata: Metadata = { title: "React playground" };

export default async function ReactPlayPage() {
  if (await isLocked(await openLabs())) redirect("/react");
  return <ReactPlay />;
}
