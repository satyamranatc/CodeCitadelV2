import { fingersUp, NOTHING, type Sight } from "@/lib/sight";
import { makeEyes, type Found, type Sense } from "./aethria-eyes";
import type { Order } from "./aethria-eyes-worker";

const ENGINE = "/vision/1.4.0/vision_wasm_internal";
/** How often each is looked at, at most, in milliseconds. Only one look happens at a time. */
const EVERY: Record<Sense, number> = { hands: 30, face: 55, body: 45, man: 30 };
export type SightState = "loading" | "on" | "failed";
type Told = { ready: Sense } | { broken: Sense; why: string } | { sense: Sense; found: Found | null; at: number };

/**
 * What Aethria sees. MediaPipe finds hands, a face, a body and the person's outline in the camera's picture, entirely on this device:
 * nothing is recorded or sent. It works in the background, and each model is fetched when it is first needed.
 */
export function openSight(video: HTMLVideoElement, told: (s: SightState) => void) {
  const hearers = new Set<(s: Sight, at: number) => void>(), asked = new Set<Sense>(), ready = new Set<Sense>(), next: Record<Sense, number> = { hands: 0, face: 0, body: 0, man: 0 }, seen: Record<Sense, number> = { hands: -1, face: -1, body: -1, man: -1 };
  let wanted: Sense[] = [], now: Sight = NOTHING, closed = false, frame = 0, busy = false, worker: Worker | null = null, here: ReturnType<typeof makeEyes> | null = null, loads: Promise<void> = Promise.resolve(), outline: ((m: NonNullable<Found["man"]>) => void) | null = null;
  const engine = () => new URL(ENGINE, location.href).href;
  function take(found: Found | null, at: number) {
    busy = false; if (closed || !found) return; const { hands, man, ...rest } = found;
    now = { ...now, ...rest, ...(hands && { hands: hands.map((h) => ({ ...h, fingers: fingersUp(h.dots, now.aspect) })) }) }; if (man) outline?.(man); hearers.forEach((f) => f(now, at));
  }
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
    if (closed) return; frame = requestAnimationFrame(tick);
    if (busy || document.hidden || video.readyState < 2 || !video.videoWidth) return;
    const at = performance.now(), due = wanted.filter((s) => ready.has(s) && at >= next[s] && video.currentTime !== seen[s]).sort((a, b) => next[a] - next[b])[0]; if (!due) return;
    seen[due] = video.currentTime; next[due] = at + EVERY[due]; now = { ...now, aspect: video.videoWidth / video.videoHeight };
    // Small is enough to find a hand in, and it is quick to hand over.
    if (worker) { busy = true; const wide = Math.min(video.videoWidth, due === "man" ? 256 : 640); createImageBitmap(video, { resizeWidth: Math.round(wide), resizeHeight: Math.round(wide / now.aspect) }).then((picture) => { if (closed || !worker) return picture.close(); worker.postMessage({ look: due, picture, at } satisfies Order, [picture]); }, () => { busy = false; }); return; }
    try { take(here!.look(due, video, at), at); } catch (e) { console.warn("[sight]", due, e); next[due] = at + 1000; }
    // On the page every look costs a moment of movement, so it rests longer.
    next[due] = Math.max(next[due], at + (performance.now() - at) * 3 + 40);
  }
  frame = requestAnimationFrame(tick); told("loading");
  return {
    /** What to look for from now on. */
    want(...list: Sense[]) { wanted = list; for (const s of ["hands", "face", "body"] as const) if (!list.includes(s)) now = { ...now, [s]: s === "hands" ? [] : null }; list.forEach(load); },
    /** Fetches a model before it is needed, so that nobody waits for it later. */
    fetch: load,
    watch(f: (s: Sight, at: number) => void) { hearers.add(f); return () => { hearers.delete(f); }; },
    /** Who gets the person's outline. */
    outline(f: typeof outline) { outline = f; },
    /** For looking into how well it goes. */
    where: () => (worker ? "worker" : "page"),
    close() { closed = true; cancelAnimationFrame(frame); hearers.clear(); outline = null; worker?.terminate(); worker = null; void loads.then(() => here?.close()); },
  };
}
export type SightEngine = ReturnType<typeof openSight>;
