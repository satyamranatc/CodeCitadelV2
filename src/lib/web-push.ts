import "server-only";
import { createCipheriv, createECDH, createHash, createHmac, createPrivateKey, hkdfSync, randomBytes, sign } from "node:crypto";
import { SITE_URL } from "./site";

/**
 * Notifications for a browser, while no page of ours is open. Each browser has an address at its own maker (Google, Apple, Mozilla
 * or Microsoft), who carries them. The words are locked for that one browser (RFC 8291), so the carrier can't read them.
 */
export interface BrowserKeys { p256dh: string; auth: string }
const un = (s: string) => Buffer.from(s, "base64url"), CURVE = "prime256v1";

/** Our signature on every notification. Made from a secret the site already has, so nobody has to keep another key, and it is the same in every build. */
function make(secret: string) {
  for (let n = 0; n < 9; n++) {
    const me = createECDH(CURVE), d = createHmac("sha256", secret).update(`web-push:${n}`).digest();
    // About one number in four billion is no key on this curve. Then the next one is taken.
    try { me.setPrivateKey(d); } catch { continue; }
    const pub = me.getPublicKey();
    return { pub: pub.toString("base64url"), key: createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", d: d.toString("base64url"), x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33).toString("base64url") } }) };
  }
  return null;
}
let kept: { of: string; is: ReturnType<typeof make> } | null = null;
const ours = () => { const s = process.env.AUTH0_SECRET; if (!s) return null; if (kept?.of !== s) kept = { of: s, is: make(s) }; return kept.is; };
/** What a browser needs to say yes to us. Null on a computer without sign-in set up. */
export const pushKey = () => ours()?.pub ?? null;

/** Only the four makers' own addresses. Otherwise anyone could have our server write to an address of their choice. */
export function isCarrier(address: string) {
  try {
    const u = new URL(address), h = u.hostname;
    return u.protocol === "https:" && !u.port && !u.username && (h === "fcm.googleapis.com" || h === "updates.push.services.mozilla.com" || h.endsWith(".push.apple.com") || h.endsWith(".notify.windows.com"));
  } catch { return false; }
}
export const areKeys = (k: BrowserKeys) => { const p = un(k.p256dh); return p.length === 65 && p[0] === 4 && un(k.auth).length === 16; };

/** RFC 8291: the words, locked so that only this browser can open them. `fixed` is there for the test, which compares with the standard's own example. */
export function lock(words: string, to: BrowserKeys, fixed?: { salt: Buffer; secret: Buffer }) {
  const me = createECDH(CURVE); if (fixed) me.setPrivateKey(fixed.secret); else me.generateKeys();
  const theirs = un(to.p256dh), mine = me.getPublicKey(), salt = fixed?.salt ?? randomBytes(16), cut = (from: Buffer, s: Buffer, info: Buffer | string, n: number) => Buffer.from(hkdfSync("sha256", from, s, info, n));
  const root = cut(me.computeSecret(theirs), un(to.auth), Buffer.concat([Buffer.from("WebPush: info\0"), theirs, mine]), 32);
  const box = createCipheriv("aes-128-gcm", cut(root, salt, "Content-Encoding: aes128gcm\0", 16), cut(root, salt, "Content-Encoding: nonce\0", 12));
  const size = Buffer.alloc(5); size.writeUInt32BE(4096); size[4] = mine.length;
  return Buffer.concat([salt, size, mine, box.update(words), box.update(Buffer.from([2])), box.final(), box.getAuthTag()]);
}

const HOUR = 3600_000, passes = new Map<string, { pass: string; until: number }>();
/** Proof for one carrier that it is us (RFC 8292). Good for twelve hours, so a class of fifty needs one and not fifty. */
function passFor(origin: string, now = Date.now()) {
  const me = ours()!, old = passes.get(origin + me.pub); if (old && old.until > now + HOUR) return old.pass;
  const until = now + 12 * HOUR, part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const said = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: origin, exp: Math.floor(until / 1000), sub: SITE_URL.startsWith("https://") ? SITE_URL : "https://www.codecitadel.in" })}`;
  const pass = `vapid t=${said}.${sign("sha256", Buffer.from(said), { key: me.key, dsaEncoding: "ieee-p1363" }).toString("base64url")}, k=${me.pub}`;
  passes.set(origin + me.pub, { pass, until }); return pass;
}

export interface WebNote { title: string; body: string; href: string; tag?: string; /** Takes the older one's place without a sound. */ quiet?: boolean; /** An open page slides this in by itself. */ card?: boolean }
const DAYS = 3 * 86_400;
/** "gone" means the person turned notifications off, or removed the browser. */
export async function tellBrowser(address: string, keys: BrowserKeys, note: WebNote): Promise<"sent" | "gone" | "failed"> {
  if (!ours() || !isCarrier(address)) return "failed";
  let body: Buffer; try { body = lock(JSON.stringify(note), keys); } catch { return "gone"; }
  try {
    const r = await fetch(address, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(15_000), body: new Uint8Array(body),
      headers: { TTL: String(DAYS), Urgency: note.quiet ? "normal" : "high", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: passFor(new URL(address).origin), ...(note.tag && { Topic: createHash("sha256").update(note.tag).digest("base64url").slice(0, 32) }) },
    });
    if (r.ok) return "sent";
    if (r.status === 404 || r.status === 410) return "gone";
    console.warn("[browser push]", new URL(address).hostname, r.status, (await r.text().catch(() => "")).slice(0, 160));
  } catch (e) { console.warn("[browser push]", e instanceof Error ? e.name : "failed"); }
  return "failed";
}
