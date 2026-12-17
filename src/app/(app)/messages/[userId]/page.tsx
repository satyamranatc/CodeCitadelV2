import type { Metadata } from "next";
import { Messages } from "../messages";
export const metadata: Metadata = { title: "Messages" };
export default async function ChatPage({ params }: PageProps<"/messages/[userId]">) { return <Messages with={(await params).userId} />; }
