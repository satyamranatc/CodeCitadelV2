import "server-only";
import { after } from "next/server";
import { callsReady, ring } from "@/lib/fast2sms";
import { hourInIndia } from "@/lib/format";
import { CallNumber } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { BatchDoc, CallNumberDoc } from "@/lib/types";
import { writersAmong } from "./community";

/** The recording always says the same, so a teacher who adds something a moment later doesn't make every phone ring again. */
const QUIET_S = 10 * 60;
/** From 9 PM Fast2SMS keeps a call until the next morning, when "off today" would be about the wrong day. */
const TOO_LATE = 21;
/** For a Class Off. Rings those of the class who gave their number for it, once the answer is on its way. Never during an exam. */
export function callClass(batch: Pick<BatchDoc, "_id" | "students">) {
  if (!callsReady() || hourInIndia() >= TOO_LATE) return;
  after(async () => {
    try {
      const all = await CallNumber.find({ _id: { $in: batch.students } }).lean<CallNumberDoc[]>(), busy = all.length ? await writersAmong(all.map((c) => c._id)) : new Set<string>();
      const numbers = [...new Set(all.filter((c) => !busy.has(String(c._id))).map((c) => c.number))];
      if (numbers.length && (await rateLimit("call", String(batch._id), 1, QUIET_S).then(() => true, () => false))) await ring(numbers);
    } catch (e) { console.warn("[calls]", e instanceof Error ? e.message : e); }
  });
}
