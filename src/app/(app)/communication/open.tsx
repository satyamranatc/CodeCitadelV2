import { Empty, PageHeader } from "@/components/ui";
import { RoadArt } from "@/components/roadmap-art";
import { groqConfigured } from "@/lib/ai";
import { requirePageUser } from "@/lib/session";
import { backToExam } from "@/server/community";

/** Who is asking, and what to show instead when the coach is closed to them. */
export async function coachUser() {
  const user = await requirePageUser(); await backToExam(user);
  const closed = !groqConfigured() ? <><PageHeader title="Communication" art={<RoadArt name="bubble" />} /><Empty title="Communication practice isn't switched on yet">The admin needs to add a Groq key on the server.</Empty></> : null;
  return { user, closed };
}
