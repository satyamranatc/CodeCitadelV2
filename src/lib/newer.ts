/** Compares the numbers, so 1.10.0 is newer than 1.9.0. Anything that isn't a version counts as not newer. */
export function isNewer(a: string, b: string) {
  const [x, y] = [a, b].map((v) => (/^\d+\.\d+\.\d+$/.test(v) ? v.split(".").map(Number) : null));
  if (!x || !y) return false;
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i]! > y[i]!;
}
