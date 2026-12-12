import { Shell } from "@/components/shell";
import { requirePageUser } from "@/lib/session";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  return <Shell name={user.name} role={user.role}>{children}</Shell>;
}
