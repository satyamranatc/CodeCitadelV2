import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { inExam } from "@/server/community";

/** Asked only when Aethria is about to mention our Instagram, at most once a day. Never while an exam is running, and teachers are told no. */
export const GET = () => api(async () => ({ ask: !(await inExam(await requirePollingUser("student", "tester"))) }));
