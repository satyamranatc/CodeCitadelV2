import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { whoIsOnline } from "@/server/presence";

/** The online page asks for this every few seconds. */
export const GET = () => api(async () => { await requirePollingUser("admin"); return whoIsOnline(); });
