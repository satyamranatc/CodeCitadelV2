import { PageHeader, Panel } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { requirePageUser } from "@/lib/session";
import { unlockOf } from "@/server/unlock";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const unlock = await unlockOf(await requirePageUser());
  return unlock && !unlock.open ? <><PageHeader title="Career" /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Career" /></Panel></> : children;
}
