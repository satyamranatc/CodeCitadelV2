import { Shell } from "@/components/shell";
import { requirePageUser } from "@/lib/session";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  return <Shell name={user.name} photo={user.photo} role={user.role}>{children}</Shell>;
}
