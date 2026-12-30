import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { newsToWait } from "@/server/news";

/** The newest stories for whoever waits for a class. A whole class asks at once, so one read serves them all. */
export async function GET() {
  return api(async () => { await requirePollingUser(); return { news: await newsToWait() }; });
}
