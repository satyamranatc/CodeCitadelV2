import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/session";
import { ensureAethria } from "@/server/aethria";
import { Messages } from "../messages";
export const metadata: Metadata = { title: "Messages", robots: { index: false, follow: false } };
export default async function ChatPage({ params, searchParams }: PageProps<"/messages/[userId]">) {
  const [{ userId }, { say: given }] = await Promise.all([params, searchParams]), say = typeof given === "string" ? given.slice(0, 500) : "";
  // The Mac app's notch asks for Aethria by name. The question waits in the box: only the person sends it.
  if (userId === "aethria") { await requirePageUser(); redirect(`/messages/${await ensureAethria()}${say ? `?say=${encodeURIComponent(say)}` : ""}`); }
  return <Messages with={userId} say={say} />;
}
