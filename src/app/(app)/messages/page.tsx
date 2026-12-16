import type { Metadata } from "next";
import { Messages } from "./messages";
/** Aethria reads and answers after the page has had its reply, and needs longer than a page load. */
export const maxDuration = 60;
export const metadata: Metadata = { title: "Messages" };
export default function MessagesPage() { return <Messages />; }
