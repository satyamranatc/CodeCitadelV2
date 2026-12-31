import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

/**
 * Every export of a "use server" file and every API route can be called by anyone who knows its address. So each one has to ask
 * who is calling. If this test names something new of yours, add the check. Add it to a list below only if strangers may use it.
 */
const ASKS = /\b(run|runLive|runWithPermission)(<[\s\S]*?>)?\(|\b(requireUser|requirePollingUser|requireLiveUser|requirePermission|careerUser|coder|setMark)\(/;
const OPEN_ACTIONS: Record<string, string> = {
  startAsStudent: "somebody without a role yet, and only their own account", pickRole: "the same choice in the phone app",
  devSignIn: "works only on a developer's own computer", requestCallback: "the public enquiry form, with a rate limit",
  joinMeeting: "anybody who holds a meeting's link, by name, with a rate limit",
  acceptStaffInvite: "somebody without a role yet, who holds an invite's secret link and has a confirmed email address",
};
const OPEN_ROUTES: Record<string, string> = {
  "app/token": "hands the phone app its session for a one-time code", "app/view/[...path]": "asks through the app's own token", "cron/aethria": "the host's timer, with a secret", "email/off": "a mail app's Unsubscribe button, with a signature", "cron/exams": "the host's timer, with a secret",
  "queues/announcements": "Vercel Queues, and Vercel closes it to everyone else. It only sends what a teacher scheduled and is due",
  "meet/[code]": "only whether the meeting behind a link has started",
  "integrations/livekit/webhook": "LiveKit, with a signature", "integrations/telegram": "Telegram, with a secret only it was given", "sheet/classes": "a teacher's sheet, with its own key", "sheet/attendance": "The Architect's own attendance app, with the same key",
};
const pieces = (file: string) => readFileSync(file, "utf8").split(/^(?=export )/m).slice(1);

test("every server action asks who is calling", () => {
  const files = globSync("src/server/actions/*.ts"), bare: string[] = [];
  for (const f of files) for (const p of pieces(f)) { const name = /^export (?:async function|const) (\w+)/.exec(p)?.[1]; if (name && !ASKS.test(p) && !OPEN_ACTIONS[name]) bare.push(`${f}: ${name}`); }
  expect(files.length).toBeGreaterThan(15); expect(bare).toEqual([]);
});
test("every API route asks who is calling, and one that changes something refuses other websites", () => {
  const files = globSync("src/app/api/**/route.ts"), bare: string[] = [], anySite: string[] = [];
  for (const f of files) {
    const route = f.replace("src/app/api/", "").replace("/route.ts", ""); if (OPEN_ROUTES[route]) continue;
    for (const p of pieces(f)) { const verb = /^export (?:async function|const) (GET|POST|PUT|PATCH|DELETE)\b/.exec(p)?.[1]; if (!verb) continue; if (!ASKS.test(p)) bare.push(`${verb} ${route}`); if (verb !== "GET" && !/refuseOtherSites\(|if \(!req\.headers\.get\("authorization"\)\) throw/.test(p)) anySite.push(`${verb} ${route}`); }
  }
  expect(files.length).toBeGreaterThan(25); expect(bare).toEqual([]); expect(anySite).toEqual([]);
});
test("nothing but actions is exported from a file whose exports anyone can call", () => {
  for (const f of globSync("src/server/actions/*.ts")) for (const p of pieces(f)) expect(p, f).toMatch(/^export (async function|type|interface)/);
});
