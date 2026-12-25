import "server-only";

/**
 * Fast2SMS rings phones in India and plays one recording that it has approved. It can't read words out, so every call says the
 * same thing: classes are off today, look in the app. Only a Class Off rings. Class Timing needs a recording of its own first. Whoever answers costs the office a little, the rest nothing.
 */
const key = () => process.env.FAST2SMS_API_KEY?.trim() ?? "", recording = () => process.env.FAST2SMS_VOICE_FILE?.trim() ?? "";
export const callsReady = () => Boolean(key() && /^\d+$/.test(recording()));
/** The ten digits Fast2SMS wants, from however someone writes their number. Null when it isn't an Indian mobile number. */
export const tidyNumber = (written: string) => { const n = written.replace(/[\s().-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, ""); return /^[6-9]\d{9}$/.test(n) ? n : null; };

/** Between 9 PM and 10 AM Fast2SMS keeps the calls until 10 AM by itself. Numbers are never written to the log. */
export async function ring(numbers: string[]) {
  const r = await fetch("https://www.fast2sms.com/dev/voice/bulk", {
    method: "POST", signal: AbortSignal.timeout(15_000), headers: { Authorization: key(), "Content-Type": "application/json" },
    body: JSON.stringify({ file_id: recording(), numbers: numbers.join(","), campaign_name: "Class off" }),
  });
  const d = (await r.json().catch(() => ({}))) as { return?: boolean };
  if (!r.ok || d.return !== true) console.warn("[calls] Fast2SMS said no:", r.status);
  return r.ok && d.return === true;
}
