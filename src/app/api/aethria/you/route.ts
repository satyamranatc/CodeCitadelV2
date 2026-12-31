import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { aboutYou } from "@/server/aethria-you";

/** Who Aethria is talking to, asked when she is about to say something. The page keeps the answer for ten minutes. */
export const GET = () => api(async () => aboutYou(await requirePollingUser()));
