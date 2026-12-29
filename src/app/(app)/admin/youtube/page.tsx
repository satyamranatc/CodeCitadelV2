import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ActionButton, CopyButton } from "@/components/client";
import { Film } from "@/components/icons";
import { RoadArt } from "@/components/roadmap-art";
import { SavedRecordings } from "@/components/saved-recordings";
import { buttonClass, Empty, List, PageHeader, Row, Section } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { type Trouble, YOUTUBE_BACK, YOUTUBE_PATH, youtubeReady } from "@/lib/youtube";
import { disconnectYouTube } from "@/server/actions/youtube";
import { channelNow, linkNow } from "@/server/youtube";

export const metadata: Metadata = { title: "YouTube" };

const SAY: Record<Trouble, string> = {
  denied: "You pressed Cancel on Google’s page, so nothing was connected.",
  old: "That try was too old, or it began in another window. Press Connect YouTube again.",
  scopes: "Google’s page has a box for each permission. Tick both, or recordings can’t be added.",
  key: "YouTube doesn’t accept our key any more. Connect again to get a new one.",
  client: "Google doesn’t know our ID or secret. Compare YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET with the client in Google’s console.",
  api: "YouTube Data API v3 isn’t turned on in your Google project. Turn it on, wait a few minutes and try again.",
  channel: "That Google account has no YouTube channel. Connect again and choose the account your channel is in.",
  google: "Google didn’t answer as it should. Try again in a few minutes.",
  slow: "Too many tries in a short time. Wait a few minutes and try again.",
  quota: "YouTube’s daily upload limit has been reached for today. Try again tomorrow.",
};
/** A plain link and not our own Link, which would open it ahead of time. */
const Connect = ({ children, quiet }: { children: ReactNode; quiet?: boolean }) => <a href={YOUTUBE_PATH} className={buttonClass(quiet ? "secondary" : "primary")}>{children}</a>;
const Trouble = ({ why }: { why: Trouble }) => <p role="alert" className="mb-5 rounded-2xl bg-danger-soft px-5 py-4">{SAY[why]}</p>;

/** Where The Architect joins the institute's YouTube channel to CodeCitadel. */
export default async function YouTubePage({ searchParams }: PageProps<"/admin/youtube">) {
  await requirePageUser("admin");
  const head = (lead: string) => <PageHeader title="YouTube" art={<RoadArt name="browser" />} lead={lead} />;
  if (!youtubeReady()) return (
    <div className="max-w-3xl">{head("Class recordings will go to your channel from here.")}
      <Empty title="YouTube isn’t set up yet" action={<CopyButton text={YOUTUBE_BACK} label="Copy redirect address" />}>Make a client in Google’s console with the redirect address below. Put its ID in YOUTUBE_CLIENT_ID and its secret in YOUTUBE_CLIENT_SECRET, here and on Vercel. The README has each step.</Empty>
    </div>
  );
  const asked = (await searchParams).trouble, link = await linkNow(), now = link && (await channelNow(link)), why = typeof asked === "string" && Object.hasOwn(SAY, asked) ? (asked as Trouble) : null;
  if (!link || !now) return (
    <div className="max-w-3xl">{head("Class recordings will go to your channel from here.")}
      {why && <Trouble why={why} />}
      <Empty title="Connect your channel" action={<Connect>Connect YouTube</Connect>}>Google asks you once. CodeCitadel may then add videos and see which channel it is. It can’t change or delete your videos, and it never sees your password.</Empty>
    </div>
  );
  const channel = "channel" in now ? now.channel : null, broken = "trouble" in now ? now.trouble : null;
  return (
    <div className="max-w-3xl">{head(channel ? "Your channel is connected. Finished class recordings upload here as Unlisted." : "Your channel needs a look.")}
      {(why ?? broken) && <Trouble why={(why ?? broken)!} />}
      {channel && !channel.long && <p role="alert" className="mb-5 rounded-2xl bg-gold-soft px-5 py-4"><strong className="font-semibold">Videos over 15 minutes aren’t allowed yet.</strong> A whole class is longer. Confirm your phone number at <a href="https://www.youtube.com/verify" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-strong underline">youtube.com/verify</a>, then open this page again.</p>}
      <Section title="Channel">
        <List><Row lead={<span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Film className="size-5" aria-hidden /></span>}
          title={<a href={`https://www.youtube.com/channel/${encodeURIComponent(link.channel)}`} target="_blank" rel="noopener noreferrer" className="hover:underline">{channel?.title ?? link.title}</a>}
          sub={[channel ? "Works" : "Not working", channel?.long && "long videos allowed", `connected ${fmtDateTime(link.at)}`].filter(Boolean).join(", ")}
          end={<ActionButton action={disconnectYouTube} variant="quiet" size="sm" confirm={{ title: "Disconnect YouTube?", body: "New recordings can’t go to your channel until you connect again. Videos that are there stay there.", cta: "Disconnect" }}>Disconnect</ActionButton>} /></List>
      </Section>
      <div className="mt-5"><Connect quiet>{channel ? "Choose another channel" : "Connect again"}</Connect></div>
      <SavedRecordings youtubeConnected={Boolean(channel)} className="mt-10" />
    </div>
  );
}
