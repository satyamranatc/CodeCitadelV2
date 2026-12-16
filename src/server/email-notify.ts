import "server-only";
import { emailConfigured, sendEmail, sendEmailBatch } from "@/lib/email";
import { Member, User } from "@/lib/models";
import type { Id, MemberDoc, UserDoc } from "@/lib/types";

const clip = (s: string, n = 180) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

async function recipientEmail(userId: string): Promise<string | null> {
  const [user, member] = await Promise.all([
    User.findById(userId).select("email").lean<UserDoc>(),
    Member.findById(userId).select("emailMuted").lean<MemberDoc>(),
  ]);
  if (!user?.email || member?.emailMuted) return null;
  return user.email;
}

/** Emails the post author when someone likes their post. */
export async function notifyLike(toId: Id | string, actorName: string, postId: string, postText: string) {
  if (!emailConfigured()) return;
  const to = await recipientEmail(String(toId));
  if (!to) return;
  await sendEmail({
    to,
    subject: `${actorName} liked your post on CodeCitadel`,
    heading: `${actorName} liked your post`,
    body: "Someone appreciated what you shared in the community.",
    quote: postText ? clip(postText) : undefined,
    ctaLabel: "View post",
    ctaPath: `/community/${postId}`,
  });
}

/** Emails the post author when someone comments on their post. */
export async function notifyReply(toId: Id | string, actorName: string, postId: string, replyText: string) {
  if (!emailConfigured()) return;
  const to = await recipientEmail(String(toId));
  if (!to) return;
  await sendEmail({
    to,
    subject: `${actorName} commented on your post`,
    heading: `${actorName} replied to your post`,
    body: "Join the conversation and reply back on CodeCitadel.",
    quote: clip(replyText, 240),
    ctaLabel: "Reply now",
    ctaPath: `/community/${postId}`,
  });
}

/** Emails a member when someone starts following them. */
export async function notifyFollow(toId: Id | string, actorId: string, actorName: string) {
  if (!emailConfigured()) return;
  const to = await recipientEmail(String(toId));
  if (!to) return;
  await sendEmail({
    to,
    subject: `${actorName} started following you on CodeCitadel`,
    heading: `${actorName} followed you`,
    body: "They'll now see your updates and posts in their Community feed.",
    ctaLabel: "View profile",
    ctaPath: `/community/people/${actorId}`,
  });
}

/** Emails all followers (who haven't muted emails) when someone they follow publishes a new post. */
export async function notifyFollowersOfPost(authorId: string, authorName: string, postId: string, postText: string) {
  if (!emailConfigured()) return;
  const followerMembers = await Member.find({ following: authorId, emailMuted: { $ne: true } }).select("_id").limit(200).lean<MemberDoc[]>();
  const followerIds = followerMembers.map((m) => m._id).filter((id) => String(id) !== authorId);
  if (!followerIds.length) return;
  const users = await User.find({ _id: { $in: followerIds } }).select("email").lean<UserDoc[]>();
  const quote = postText ? clip(postText, 220) : "Shared a new photo or code snippet.";
  await sendEmailBatch(
    users
      .filter((u) => Boolean(u.email))
      .map((u) => ({
        to: u.email,
        subject: `${authorName} posted on CodeCitadel`,
        heading: `New post from ${authorName}`,
        body: `${authorName}, who you follow on CodeCitadel, just shared something new.`,
        quote,
        ctaLabel: "Read post",
        ctaPath: `/community/${postId}`,
      })),
  );
}
