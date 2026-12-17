/** The sums behind the network calculator in the Networking notes. An address is one number of 32 bits. */
export const toNumber = (ip: string) => { const p = ip.trim().split("."); return p.length === 4 && p.every((x) => /^\d{1,3}$/.test(x) && Number(x) < 256) ? p.reduce((n, x) => n * 256 + Number(x), 0) : null; };
export const toIp = (n: number) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join(".");
export function subnet(ip: string, prefix: number) {
  const n = toNumber(ip); if (n === null || prefix < 0 || prefix > 32) return null;
  const size = 2 ** (32 - prefix), first = Math.floor(n / size) * size, last = first + size - 1;
  // A /31 is a line between two routers and a /32 is one machine, so there no address is set aside.
  return { bits: n.toString(2).padStart(32, "0"), mask: toIp(2 ** 32 - size), network: toIp(first), broadcast: toIp(last), from: toIp(prefix > 30 ? first : first + 1), to: toIp(prefix > 30 ? last : last - 1), hosts: prefix > 30 ? size : size - 2 };
}
/** Seconds to fetch `files` one after the other: for each, one trip there and back, and then the bytes. */
export const loadTime = (files: number, kb: number, trip: number, mbps: number) => files * (trip / 1000 + (kb * 8) / 1000 / mbps);
