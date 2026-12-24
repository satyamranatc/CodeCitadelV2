/** Tells Telegram where to bring what people write to the bot. Run once, and again if the bot or the site's address changes: npm run telegram:setup -- https://your-site */
import { hookSecret } from "@/lib/telegram";

const token = process.env.TELEGRAM_BOT_TOKEN, site = (process.argv[2] ?? process.env.APP_BASE_URL ?? "").replace(/\/$/, "");
if (!token) throw new Error("Put TELEGRAM_BOT_TOKEN in .env.local first.");
if (!site.startsWith("https://")) throw new Error("Telegram needs the live https address: npm run telegram:setup -- https://your-site");
const ask = async (what: string, body: object = {}) => { const r = (await (await fetch(`https://api.telegram.org/bot${token}/${what}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json()) as { ok: boolean; description?: string; result?: { username?: string } }; if (!r.ok) throw new Error(`Telegram said: ${r.description}`); return r.result; };
const me = await ask("getMe");
await ask("setWebhook", { url: `${site}/api/integrations/telegram`, secret_token: hookSecret(), allowed_updates: ["message"] });
await ask("setMyCommands", { commands: [{ command: "stop", description: "Stop these messages" }] });
console.log(`Ready. The bot is @${me?.username}: TELEGRAM_BOT_NAME should be ${me?.username}, here and on Vercel.`);
