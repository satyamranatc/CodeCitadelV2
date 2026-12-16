import { Kalam } from "next/font/google";
import { PublicLock } from "@/components/unlock";
/** Handwriting for the margins. Only the notes load it. */
const hand = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-hand", display: "swap" });
/** The pages stay public. A student who still owes the community a post sees the reminder over them. */
export default function Layout({ children }: { children: React.ReactNode }) { return <div className={hand.variable}>{children}<PublicLock path="/notes" /></div>; }
