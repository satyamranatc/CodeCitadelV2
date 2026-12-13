import { PublicLock } from "@/components/unlock";
/** The pages stay public. A student who still owes the community a post sees the reminder over them. */
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}<PublicLock path="/practice" /></>; }
