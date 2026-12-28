import type { Metadata } from "next";
import { ActionButton, CopyButton } from "@/components/client";
import { RoadArt } from "@/components/roadmap-art";
import { TelegramForm } from "@/components/telegram-form";
import { Empty, List, PageHeader, Row, Section } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDateTime, plural } from "@/lib/format";
import { Batch, TelegramLink, TelegramSend } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import { MONTH_MOST, telegramReady, TEXT_MOST } from "@/lib/telegram";
import type { BatchDoc, TelegramLinkDoc, TelegramSendDoc } from "@/lib/types";
import { askForNumbers } from "@/server/actions/telegram";
import { usedThisMonth, withoutNumber } from "@/server/telegram";

export const metadata: Metadata = { title: "Telegram" };

/** One message to every student who connected Telegram, or to one class. */
export default async function TelegramPage() {
  await requirePageUser("admin");
  if (!telegramReady()) return <><PageHeader title="Telegram" art={<RoadArt name="bubble" />} /><Empty title="Telegram isn't set up yet">Make a free bot with @BotFather on Telegram. Put its token in TELEGRAM_BOT_TOKEN and its username, which ends in bot, in TELEGRAM_BOT_NAME on Vercel, and run npm run telegram:setup once.</Empty></>;
  await connectDb();
  const [links, batches, used, sends, silent] = await Promise.all([TelegramLink.find().select("_id").lean<TelegramLinkDoc[]>(), Batch.find({ archivedAt: null }).select("name students").sort({ name: 1 }).lean<BatchDoc[]>(), usedThisMonth(), TelegramSend.find().sort({ at: -1 }).limit(20).lean<TelegramSendDoc[]>(), withoutNumber()]);
  const on = new Set(links.map((l) => String(l._id))), left = Math.max(0, MONTH_MOST - used);
  const groups = [{ id: "", name: "Everyone", people: on.size }, ...batches.map((b) => ({ id: String(b._id), name: b.name, people: b.students.filter((s) => on.has(String(s))).length }))];
  return (
    <div className="max-w-3xl">
      <PageHeader title="Telegram" art={<RoadArt name="bubble" />} lead={`${plural(on.size, "person", "people")} connected. ${left.toLocaleString("en-IN")} of ${MONTH_MOST.toLocaleString("en-IN")} messages left this month. Class Timing and Class Off announcements reach them by themselves.`} />
      <TelegramForm groups={groups} left={left} most={TEXT_MOST} />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gold-soft px-5 py-4"><p className="min-w-0 flex-1 basis-60"><strong className="font-semibold">Students connect once.</strong> Send them this link. They press Connect Telegram, then Start.</p><CopyButton text={`${SITE_URL}/settings#telegram`} label="Copy link" /></div>
      {silent.length > 0 && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-soft px-5 py-4"><p className="min-w-0 flex-1 basis-60"><strong className="font-semibold">{plural(silent.length, "connected student")} can&rsquo;t be called yet.</strong> The bot asks them to tap Share my number, which turns on calls when class is off.</p><ActionButton action={askForNumbers} variant="secondary" confirm={{ title: "Ask for their numbers?", cta: "Ask them", body: `${plural(silent.length, "student")} will get one message on Telegram.` }}>Ask them</ActionButton></div>}
      <Section title="Sent" className="mt-10">{sends.length ? <List>{sends.map((s) => <Row key={String(s._id)} title={<span className="line-clamp-2 whitespace-pre-wrap">{s.text}</span>} sub={`${s.to}, ${fmtDateTime(s.at)}`} end={<span className="num text-muted">{s.done ? `Reached ${s.sent} of ${s.people}` : "Not finished"}</span>} />)}</List> : <Empty title="Nothing sent yet">Your messages, and how many people each one reached, are kept here.</Empty>}</Section>
    </div>
  );
}
