import { makeHands } from "@/lib/hands";
import { NOTHING, type Sight } from "@/lib/sight";
import { makeEyes, type Found, type Sense } from "./aethria-eyes";
import type { Order } from "./aethria-eyes-worker";

const ENGINE = "/vision/1.4.0/vision_wasm_internal";
/** How often each is looked at, at most, in milliseconds. Only one look happens at a time, and hands go first: a late hand is felt, a late face isn't. */
const EVERY: Record<Sense, number> = { hands: 22, face: 60, body: 45, man: 30 }, FACE_BESIDE_HANDS = 150, NO_HANDS = 55, MAN_BESIDE_HANDS = 62;
/** How wide the picture is that the models get. A slow device gets a smaller one. */
const WIDTHS = [640, 480, 352] as const;
export type SightState = "loading" | "on" | "failed";
type Told = { ready: Sense } | { broken: Sense; why: string } | { sense: Sense; found: Found | null; at: number };

/**
 * What Aethria sees. MediaPipe finds hands, a face, a body and the person's outline in the camera's picture, entirely on this device:
 * nothing is recorded or sent. It works in the background, and each model is fetched when it is first needed.
 */
export function openSight(video: HTMLVideoElement, told: (s: SightState) => void) {
  const hearers = new Set<(s: Sight, at: number) => void>(), asked = new Set<Sense>(), ready = new Set<Sense>(), next: Record<Sense, number> = { hands: 0, face: 0, body: 0, man: 0 }, seen: Record<Sense, number> = { hands: -1, face: -1, body: -1, man: -1 };
  const track = makeHands(), took: number[] = [];
  let wide = 0, sized = 0, wanted: Sense[] = [], now: Sight = NOTHING, closed = false, frame = 0, busy = false, worker: Worker | null = null, here: ReturnType<typeof makeEyes> | null = null, loads: Promise<void> = Promise.resolve(), outline: ((m: NonNullable<Found["man"]>) => void) | null = null;
  const engine = () => new URL(ENGINE, location.href).href;
  function take(found: Found | null, at: number) {
    busy = false; if (closed) return; if (found) {
      const { hands, man, ...rest } = found, seen = hands && track.feed(hands, at, now.aspect);
      if (hands) { took.push(performance.now() - at); if (took.length > 40) took.shift(); settle(at); }
      now = { ...now, ...rest, hands: seen?.hands ?? now.hands, events: seen?.events ?? [] }; if (man) outline?.(man); hearers.forEach((f) => f(now, at));
    }
    // The next picture may already be waiting.
    if (worker) tick();
  }
  const middle = () => [...took].sort((a, b) => a - b)[took.length >> 1] ?? 0;
  /** Smaller pictures when looking takes too long, and larger ones again when there is time to spare. */
  function settle(at: number) { if (took.length < 25 || at - sized < 4000) return; const ms = middle(), to = ms > 60 ? wide + 1 : ms < 24 ? wide - 1 : wide; if (to !== wide && to >= 0 && to < WIDTHS.length) { wide = to; sized = at; took.length = 0; } }
  /** On the page itself: the way for browsers whose workers can't draw. */
  function stayHere() { if (here || closed) return; worker?.terminate(); worker = null; busy = false; ready.clear(); here = makeEyes(engine()); const again = [...asked]; asked.clear(); again.forEach(load); }
  function load(sense: Sense) {
    if (asked.has(sense)) return; asked.add(sense);
    if (worker) { worker.postMessage({ load: sense, engine: engine() } satisfies Order); return; }
    loads = loads.then(async () => { if (closed) return; try { await here!.load(sense); ready.add(sense); told("on"); } catch (e) { console.warn("[sight]", sense, e); if (!closed && !ready.size) told("failed"); } });
  }
  try {
    if (typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") throw new Error("no worker");
    worker = new Worker(new URL("./aethria-eyes-worker.ts", import.meta.url), { type: "module" }); worker.onerror = (e) => { console.warn("[sight] worker", e.message); stayHere(); };
    worker.onmessage = ({ data }: MessageEvent<Told>) => {
      if (closed) return; if ("ready" in data) { ready.add(data.ready); told("on"); } else if ("broken" in data) { console.warn("[sight]", data.broken, data.why); if (!ready.size) stayHere(); } else take(data.found, data.at);
    };
  } catch { stayHere(); }
  function tick() {
    if (closed || busy || document.hidden || video.readyState < 2 || !video.videoWidth) return;
    const at = performance.now(), can = wanted.filter((s) => ready.has(s) && at >= next[s] && video.currentTime !== seen[s]), due = can.find((s) => s !== "hands" && at - next[s] > 40) ?? (can.includes("hands") ? "hands" : can.sort((a, b) => next[a] - next[b])[0]); if (!due) return;
    seen[due] = video.currentTime; next[due] = at + (due === "face" && now.hands.length ? FACE_BESIDE_HANDS : due === "hands" && !now.hands.length ? NO_HANDS : due === "man" && wanted.includes("hands") ? MAN_BESIDE_HANDS : EVERY[due]); now = { ...now, aspect: video.videoWidth / video.videoHeight };
    // Small is enough to find a hand in, and it is quick to hand over.
    if (worker) { busy = true; const w = Math.min(video.videoWidth, due === "man" ? 256 : WIDTHS[wide]!); createImageBitmap(video, { resizeWidth: Math.round(w), resizeHeight: Math.round(w / now.aspect) }).then((picture) => { if (closed || !worker) return picture.close(); worker.postMessage({ look: due, picture, at } satisfies Order, [picture]); }, () => { busy = false; }); return; }
    try { take(here!.look(due, video, at), at); } catch (e) { console.warn("[sight]", due, e); next[due] = at + 1000; }
    // On the page every look costs a moment of movement, so it rests longer.
    next[due] = Math.max(next[due], at + (performance.now() - at) * 3 + 40);
  }
  // A new picture is looked at the moment it is there. Browsers that don't tell are asked at every frame.
  const film = video as HTMLVideoElement & { requestVideoFrameCallback?: (f: () => void) => number; cancelVideoFrameCallback?: (n: number) => void }, tells = Boolean(film.requestVideoFrameCallback); let shot = 0;
  const loop = () => { if (closed) return; frame = requestAnimationFrame(loop); tick(); }, onShot = () => { if (closed) return; shot = film.requestVideoFrameCallback!(onShot); tick(); };
  if (tells) shot = film.requestVideoFrameCallback!(onShot); else frame = requestAnimationFrame(loop); told("loading");
  return {
    /** What to look for from now on. */
    want(...list: Sense[]) { wanted = list; for (const s of ["hands", "face", "body"] as const) if (!list.includes(s)) now = { ...now, [s]: s === "hands" ? [] : null }; if (!list.includes("hands")) track.clear(); list.forEach(load); },
    /** Fetches a model before it is needed, so that nobody waits for it later. */
    fetch: load,
    watch(f: (s: Sight, at: number) => void) { hearers.add(f); return () => { hearers.delete(f); }; },
    /** Who gets the person's outline. */
    outline(f: typeof outline) { outline = f; },
    /** For looking into how well it goes. */
    how: () => ({ where: worker ? "worker" : "page", ms: Math.round(middle()), wide: WIDTHS[wide]! }),
    close() { closed = true; cancelAnimationFrame(frame); film.cancelVideoFrameCallback?.(shot); hearers.clear(); outline = null; worker?.terminate(); worker = null; void loads.then(() => here?.close()); },
  };
}
export type SightEngine = ReturnType<typeof openSight>;
