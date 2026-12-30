import { describe, expect, it } from "vitest";
import { type Answer, Halt, has, nextSize, type Road, sendVideo, STEP, waitFor } from "@/lib/youtube-send";

/** A stand-in for YouTube that keeps what arrives, and an unlucky line to it. `luck` is asked before each call and may break it. */
type Bad = "" | "offline" | "cut" | "late" | "503" | "429" | "400" | "404" | "limit" | "401" | "norange";
function world(total: number, luck: (n: number, what: "start" | "put" | "ask") => Bad = () => "") {
  const s = { got: 0, sessions: 0, done: false, sent: 0, kept: undefined as string | undefined, waits: [] as number[], n: 0, news: [] as { sent: number; waiting: boolean }[], id: "video12345", videos: 0, clock: 0 };
  let live = "";
  const answer = (): Answer => (s.done ? { status: 200, id: s.id } : { status: 308, range: s.got ? `bytes=0-${s.got - 1}` : null });
  const bad = (b: Bad): Answer | null => { if (b === "offline") throw new TypeError("Failed to fetch"); return b === "503" ? { status: 503 } : b === "429" ? { status: 429 } : b === "400" ? { status: 400 } : b === "limit" ? { status: 403, reason: "uploadLimitExceeded" } : b === "401" ? { status: 401 } : b === "404" ? (live = "", { status: 404 }) : null; };
  const road: Road = {
    start: async () => { const b = luck(s.n++, "start"); bad(b); live = `address-${++s.sessions}`; s.got = 0; s.done = false; return live; },
    put: async (url, from, to) => {
      const b = luck(s.n++, "put"); s.clock += 10_000; if (url !== live) return { status: 404 }; const no = bad(b); if (no) return no;
      if (from !== s.got) return { status: 400 };
      expect(to === total || (to - from) % STEP === 0).toBe(true); expect(to).toBeGreaterThan(from);
      // The line breaks in the middle: YouTube keeps whole steps of what came.
      const came = b === "cut" ? Math.floor((to - from) / 2 / STEP) * STEP : to - from; s.got += came; s.sent += to - from;
      if (s.got === total && !s.done) { s.done = true; s.videos++; }
      if (b === "cut" || b === "late") throw new TypeError("Failed to fetch");
      return b === "norange" && !s.done ? { status: 308 } : answer();
    },
    ask: async (url) => { const b = luck(s.n++, "ask"); if (url !== live) return { status: 404 }; return bad(b) ?? answer(); },
    keep: async (url) => { s.kept = url; }, clear: async () => {}, sleep: async (ms) => { s.waits.push(ms); }, tell: (n) => s.news.push(n), now: () => s.clock,
  };
  return { s, road };
}
const MB = 1024 * 1024, SIZE = 100 * MB + 12_345;
const halt = async (p: Promise<unknown>) => { try { await p; } catch (e) { if (e instanceof Halt) return e.why; throw e; } return "no halt"; };

describe("a recording on its way to YouTube", () => {
  it("arrives whole, and once", async () => {
    const { s, road } = world(SIZE); expect(await sendVideo(SIZE, undefined, road)).toBe("video12345");
    expect(s).toMatchObject({ got: SIZE, sent: SIZE, sessions: 1, videos: 1, waits: [] }); expect(s.kept).toBe("address-1");
  });
  it("goes on where it was after the page was closed", async () => {
    const { s, road } = world(SIZE), first = await road.start(); s.got = 60 * MB; expect(await sendVideo(SIZE, first, road)).toBe("video12345");
    expect(s.sessions).toBe(1); expect(s.sent).toBe(SIZE - 60 * MB);
  });
  it("finds the video when only the last answer was lost, and never makes a second one", async () => {
    const { s, road } = world(SIZE, (n, what) => (what === "put" && s.got + 40 * MB >= SIZE ? "late" : "")); await sendVideo(SIZE, undefined, road); expect(s.videos).toBe(1); expect(s.sessions).toBe(1);
    // The page was closed at that very moment. The next one is told the id at once.
    const again = await sendVideo(SIZE, "address-1", road); expect(again).toBe("video12345"); expect(s.videos).toBe(1);
  });
  it("waits as long as it takes when the internet is away, and longer each time", async () => {
    const { s, road } = world(SIZE, (n) => (n > 2 && n < 60 ? "offline" : "")); await sendVideo(SIZE, undefined, road);
    expect(s.videos).toBe(1); expect(s.waits.slice(0, 6)).toEqual([2000, 4000, 8000, 15_000, 30_000, 60_000]); expect(Math.max(...s.waits)).toBe(60_000); expect(s.news.some((n) => n.waiting)).toBe(true); expect(s.news.at(-1)!.waiting).toBe(false);
  });
  it("survives any mix of breaks, and what arrives is always whole", async () => {
    // Numbers that only look random, so a failure can be repeated.
    for (let seed = 1; seed <= 300; seed++) {
      let x = seed * 7919; const roll = () => (x = (x * 48_271) % 2_147_483_647) / 2_147_483_647, kinds: Bad[] = ["offline", "cut", "late", "503", "429", "norange"];
      const { s, road } = world(SIZE, () => (roll() < 0.45 ? kinds[Math.floor(roll() * kinds.length)]! : "")); await sendVideo(SIZE, undefined, road);
      expect(s.got, `seed ${seed}`).toBe(SIZE); expect(s.videos).toBe(1); expect(s.sessions).toBe(1);
    }
  });
  it("starts over by itself when YouTube forgot the address, but not for ever", async () => {
    const once = world(SIZE, (n) => (n === 3 ? "404" : "")); await sendVideo(SIZE, undefined, once.road); expect(once.s.sessions).toBe(2); expect(once.s.videos).toBe(1);
    const old = world(SIZE); await sendVideo(SIZE, "from-last-week", old.road); expect(old.s.sessions).toBe(1); expect(old.s.kept).toBe("address-1");
    const always = world(SIZE, (_, what) => (what === "put" ? "404" : "")); expect(await halt(sendVideo(SIZE, undefined, always.road))).toBe("lost");
  });
  it("stops at the daily limit and forgets that address, so tomorrow it begins cleanly", async () => {
    const { s, road } = world(SIZE, (_, what) => (what === "put" ? "limit" : "")); expect(await halt(sendVideo(SIZE, undefined, road))).toBe("quota"); expect(s.kept).toBeUndefined(); expect(s.waits).toEqual([]);
  });
  it("asks how much is there after a no, and gives up when the no stays", async () => {
    const once = world(SIZE, (n) => (n === 2 ? "400" : "")); await sendVideo(SIZE, undefined, once.road); expect(once.s.videos).toBe(1);
    const always = world(SIZE, (_, what) => (what === "put" ? "400" : "")); expect(await halt(sendVideo(SIZE, undefined, always.road))).toBe("refused");
  });
  it("stops at once when it is told to", async () => {
    const { road } = world(SIZE); road.clear = async () => { throw new DOMException("Stopped", "AbortError"); };
    await expect(sendVideo(SIZE, undefined, road)).rejects.toThrow("Stopped");
  });
  it("sends larger pieces on a fast line and smaller ones on a slow one, always in YouTube's steps", () => {
    expect(nextSize(32 * STEP, 1000)).toBe(64 * STEP); expect(nextSize(256 * STEP, 1000)).toBe(256 * STEP); expect(nextSize(32 * STEP, 10_000)).toBe(32 * STEP);
    for (let n = 256 * STEP; n > 4 * STEP; n = nextSize(n, 60_000)) expect(n % STEP).toBe(0); expect(nextSize(4 * STEP, 60_000)).toBe(4 * STEP);
    expect(has("bytes=0-262143")).toBe(262_144); expect(has(null)).toBeNull(); expect(has("nonsense")).toBeNull(); expect(waitFor(0)).toBe(2000); expect(waitFor(99)).toBe(60_000);
  });
});
