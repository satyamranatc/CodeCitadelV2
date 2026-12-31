import { UserError } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { VIDEO_TAB } from "@/lib/live-direct";
import { AuthError, ForbiddenError } from "@/lib/session";
import type { AnyId } from "@/lib/types";
import { liveAccess, requireLiveUser } from "@/server/meeting-door";
import { isIn, someoneHere, viewLive } from "@/server/live";
import { comeIn } from "@/server/live-doors";
import { hearing, watchLive } from "@/server/live-hub";

/** The free plan stops a function at 300 seconds, so each stream ends itself first and the browser reconnects. */
export const maxDuration = 300;
const HERE_MS = 5000, STILL_IN_MS = 30_000;
const lifetime = () => 240_000 + Math.random() * 40_000; // spread out, so a class doesn't reconnect all at once

export async function GET(req: Request, { params }: RouteContext<"/api/live/[batchId]/stream">) {
  try {
    const id = (await params).batchId, user = await requireLiveUser(id, true);
    // Asked for by name: installed phone apps read every event here as the state of the class.
    const ask = new URL(req.url).searchParams, withCode = ask.has("lab"), tab = ask.get("tab"), video = tab?.startsWith(VIDEO_TAB);
    await connectDb();
    const { canTeach } = await liveAccess(id, user);
    const text = new TextEncoder();
    let close = () => {};
    const body = new ReadableStream<Uint8Array>({
      start(out) {
        let open = true, last = "", leave = () => {}, goOut = () => {}, there: AnyId | null = null;
        const stay = () => { if (there) void someoneHere(there).catch(() => {}); };
        const write = (s: string) => { if (open) try { out.enqueue(text.encode(s)); } catch { close(); } };
        // The video listens for these: a phone that changed networks, or a program that holds the stream back, looks open and says nothing.
        const here = () => { if (hearing(id)) write("event: here\ndata: 1\n\n"); };
        const beat = video ? setInterval(here, HERE_MS) : setInterval(() => write(": still here\n\n"), 25_000), end = setTimeout(() => close(), lifetime());
        // Somebody taken off the class stops hearing it too. The class is remembered for 20 seconds, so a full room costs one small read.
        const still = setInterval(() => { stay(); void liveAccess(id, user).catch((err) => { if (err instanceof UserError) close(); }); }, STILL_IN_MS);
        close = () => {
          if (!open) return;
          open = false; clearInterval(beat); clearInterval(still); clearTimeout(end); leave(); goOut();
          try { out.close(); } catch { /* the browser already went away */ }
        };
        goOut = comeIn(user.id, tab ? `${id}:${tab}` : "", () => close());
        write("retry: 1000\n\n");
        leave = watchLive(id, (data) => {
          const next = JSON.stringify(viewLive(data, user.id, canTeach)), was = there;
          there = data && isIn(data, user.id, canTeach) ? data.session._id : null; if (there && !was) stay();
          // The video only needs the introductions. The rest reaches the class's own page.
          if (video ? !data : next !== last) { last = next; write(`data: ${next}\n\n`); }
          if (!data) close();
        }, video ? { all: false, tell: () => {}, peer: `${user.id}.${tab}`, meet: (s) => write(`event: peer\ndata: ${JSON.stringify(s)}\n\n`) } : withCode ? { all: canTeach, tell: (c) => write(`event: code\ndata: ${JSON.stringify(c)}\n\n`), ...(tab && { peer: `${user.id}.${tab}`, meet: (s) => write(`event: peer\ndata: ${JSON.stringify(s)}\n\n`) }) } : undefined);
        if (video) here();
        if (!open) leave(); // the class had already ended, so it closed before `leave` was known
        req.signal.addEventListener("abort", () => close());
      },
      cancel() { close(); },
    });
    return new Response(body, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" } });
  } catch (err) {
    const status = err instanceof ForbiddenError || err instanceof UserError ? 403 : err instanceof AuthError ? 401 : 500;
    if (status === 500) console.error("[live stream]", err);
    return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  }
}
