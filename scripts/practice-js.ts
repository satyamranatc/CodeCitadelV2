/**
 * Runs every JavaScript question in a real Chrome, through the same code students use and under the live site's security rules:
 * `npm run practice:js`, or with ids to run only those.
 * The model answer has to pass every check. The starting code and an empty editor must not. Nothing is sent anywhere.
 */
import { inChrome } from "./practice-chrome";

const only = process.argv.slice(2);
await inChrome(`export { judgeJs } from "@/lib/data-lab/js-run"; export { JS_TASKS } from "@/lib/data-lab/js-tasks"; export { JS_ANSWERS } from "./tests/js-answers";`, async (run) => {
  // Four at a time: quick, and the timers still get their turn.
  const bad = (await run(`(async () => { const { judgeJs, JS_TASKS, JS_ANSWERS } = kit, only = ${JSON.stringify(only)}, left = JS_TASKS.filter((t) => !only.length || only.includes(t.id)), out = [];
    const say = (r) => r.checks.filter((c) => !c.ok).map((c) => c.label + ": " + (c.note ?? "")).join(" | ");
    await Promise.all([1, 2, 3, 4].map(async () => { for (let t; (t = left.shift()); ) {
      const right = await judgeJs(t, JS_ANSWERS[t.id] ?? ""); if (!right.checks.every((c) => c.ok)) out.push(t.id + " MODEL ANSWER FAILS  " + say(right));
      for (const [name, code] of [["starting code", t.starter], ["empty answer", ""]]) { const r = await judgeJs(t, code); if (r.checks.every((c) => c.ok)) out.push(t.id + " passes with the " + name); }
    } })); return { out, n: only.length || JS_TASKS.length }; })()`)) as { out: string[]; n: number };
  console.log(bad.out.join("\n") || `All ${bad.n} model answers pass, and no question passes without one.`);
  return bad.out.length ? 1 : 0;
});
