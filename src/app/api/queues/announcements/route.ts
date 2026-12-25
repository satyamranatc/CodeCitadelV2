import { handleCallback } from "@vercel/queue";
import { connectDb } from "@/lib/db";
import { woken } from "@/server/announcements";
export const maxDuration = 60;

/**
 * Vercel Queues calls this when a scheduled announcement is due (see vercel.json, which also closes it to everyone else). If it
 * fails it is tried again, a little later each time. Trying again is safe: `deliver` lets only one through.
 */
export const POST = handleCallback<{ id: string }>(async (sent) => { const id = String(sent?.id); if (/^[a-f\d]{24}$/.test(id)) { await connectDb(); await woken(id); } }, {
  retry: (_, { deliveryCount }) => (deliveryCount > 12 ? { acknowledge: true } : { afterSeconds: Math.min(600, 10 * 2 ** deliveryCount) }),
});
