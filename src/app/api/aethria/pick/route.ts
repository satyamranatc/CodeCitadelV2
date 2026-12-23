import { api } from "@/lib/action";
import { dayKey } from "@/lib/format";
import { requirePollingUser } from "@/lib/session";
import { pickToday } from "@/server/pick-reminder";

/** Asked once a day, when Aethria is about to come out. Null on most days. */
export const GET = () => api(async () => { const user = await requirePollingUser("student", "tester", "fellowship"); return { pick: await pickToday(user, dayKey(new Date())) }; });
