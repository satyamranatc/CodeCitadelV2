import { makeEyes, type Sense } from "./aethria-eyes";

/** Aethria's eyes, away from the page, so that looking never makes it stutter. */
const own = self as unknown as { postMessage(m: unknown, give?: Transferable[]): void; onmessage: ((e: MessageEvent<Order>) => void) | null };
export type Order = { load: Sense; engine: string } | { look: Sense; picture: ImageBitmap; at: number };
let eyes: ReturnType<typeof makeEyes> | null = null;
own.onmessage = async ({ data }) => {
  if ("load" in data) { try { eyes ??= makeEyes(data.engine); await eyes.load(data.load); own.postMessage({ ready: data.load }); } catch (e) { own.postMessage({ broken: data.load, why: String(e) }); } return; }
  try { const found = eyes!.look(data.look, data.picture, data.at); own.postMessage({ sense: data.look, found, at: data.at }, found.man ? [found.man.data.buffer] : []); } catch (e) { own.postMessage({ sense: data.look, found: null, at: data.at, why: String(e) }); } finally { data.picture.close(); }
};
