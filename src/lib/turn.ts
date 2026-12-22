import { cached } from "./cached";

/** Tells a browser how others can reach it. Free, and no picture or sound passes through. */
const STUN: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
const LASTS_S = 6 * 3600;
/**
 * Some networks, mobile ones above all, let no two browsers meet. For those a relay carries the class, still locked so the relay can't see it.
 * Cloudflare gives 1,000 GB a month free. Needs TURN_KEY_ID and TURN_KEY_API_TOKEN; without them those few students can't join the video.
 */
export async function iceServers(): Promise<RTCIceServer[]> {
  const id = process.env.TURN_KEY_ID?.trim(), key = process.env.TURN_KEY_API_TOKEN?.trim();
  if (!id || !key) return STUN;
  return cached("turn", (LASTS_S / 2) * 1000, async () => {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials/generate-ice-servers`, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ ttl: LASTS_S }), signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!r.ok) throw new Error(`the relay said ${r.status}`);
    const list = ((await r.json()) as { iceServers?: RTCIceServer[] }).iceServers ?? [];
    // Browsers wait a long time on port 53, and the rest are the same servers.
    return list.map((s) => ({ ...s, urls: [s.urls].flat().filter((u) => !/:53(\?|$)/.test(u)) }));
  }).catch((err: unknown) => { console.warn("[relay]", err instanceof Error ? err.message : err); return STUN; });
}
