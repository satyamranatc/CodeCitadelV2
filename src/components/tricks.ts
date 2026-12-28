/**
 * Every character (RoadArt and Buddy) knows one small trick of its own, drawn in tricks.css. This decides when it plays:
 * once when its page is first opened, and whenever somebody points at it, or at the card or link it stands on, or taps it.
 * Eyes and PageMotion call this, and both stay away from an exam and from people who asked for less motion.
 */
const LONG = 1300, playing = new Map<Element, ReturnType<typeof setTimeout>>();
/** The character that is meant by whatever is under the pointer. */
const of = (target: EventTarget | null) => target instanceof Element ? target.closest("svg[data-trick]") ?? target.closest("a, button, summary")?.querySelector("svg[data-trick]") ?? null : null;

export function play(el: Element, how: "" | "giggle" = "") {
  // Whoever is in the middle of it finishes first. Only the giggles may interrupt.
  if (playing.has(el) && !how) return;
  clearTimeout(playing.get(el));
  // Taken off and put back with a look in between, so the browser starts it from the beginning.
  if (el.hasAttribute("data-play")) { el.removeAttribute("data-play"); el.getBoundingClientRect(); }
  el.setAttribute("data-play", how);
  // The browser's own animation, so a drawing that has one already (the one on the landing page) doesn't begin that again afterwards.
  if (how) el.animate?.({ transform: ["none", "scale(1.07, 0.9)", "rotate(-4deg)", "rotate(4deg)", "rotate(-4deg)", "rotate(4deg)", "rotate(-2deg)", "none"] }, { duration: 640, easing: "ease-in-out" });
  playing.set(el, setTimeout(() => { playing.delete(el); el.removeAttribute("data-play"); }, LONG));
}

/** The pages whose character has said hello since this tab was opened. A page opened ten times a day is greeted once. */
const met = new Set<string>();
export function hello(root: ParentNode) {
  const el = root.querySelector("[data-hello] svg[data-trick]"), page = location.pathname;
  // Those pages show marks, and nobody should be waved at over a low one.
  if (!el || met.has(page) || /^\/(attempts|results)(\/|$)/.test(page)) return;
  met.add(page);
  setTimeout(() => { if (el.isConnected) play(el); }, 700);
}

let over: Element | null = null, poked = { el: null as Element | null, times: 0, at: 0 };
/** A mouse that comes in. Moving about on the same card doesn't start it again. */
export function pointed(e: PointerEvent) {
  if (e.pointerType !== "mouse") return;
  const el = of(e.target);
  if (el && el !== over) play(el);
  over = el;
}
/** A tap. The third quick one on the same character makes it giggle. */
export function tapped(e: PointerEvent) {
  const el = of(e.target); if (!el) return;
  const again = poked.el === el && e.timeStamp - poked.at < 900;
  poked = { el, times: again ? poked.times + 1 : 1, at: e.timeStamp };
  if (poked.times >= 3) { poked.times = 0; play(el, "giggle"); } else play(el);
}
