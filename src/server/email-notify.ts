import "server-only";
import { emailConfigured, sendEmail, sendEmailBatch } from "@/lib/email";
import { Member, User } from "@/lib/models";
import type { Id, MemberDoc, UserDoc } from "@/lib/types";
import { apartFrom } from "./community";
import type { ReplyNews } from "./reply-news";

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

/** Emails the person whose post it is, and nobody else, what someone wrote under it. */
export async function notifyReply({ to, from, post, postText, text, answer }: ReplyNews, says: string) {
  if (!emailConfigured()) return;
  const email = await recipientEmail(String(to));
  if (!email) return;
  await sendEmail({
    to: email,
    subject: says,
    heading: says,
    from: from.name,
    body: "",
    quote: clip(text, 600),
    about: postText.trim() ? { label: answer ? "The post" : "Your post", text: clip(postText, 140) } : undefined,
    ctaLabel: `Reply to ${from.name.split(" ")[0]}`,
    ctaPath: `/community/${post}`,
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

/**
 * Emails the followers of whoever posts. With `everyStudent`, for a teacher's post, every student gets it as well, following or not.
 * People who turned emails off, were removed from the community, or are blocked by the author (or block them) are left out.
 */
export async function notifyOfPost(author: { id: string; name: string }, postId: string, postText: string, everyStudent = false) {
  if (!emailConfigured()) return;
  const [followers, silent, apart] = await Promise.all([
    Member.find({ following: author.id }).select("_id").lean<MemberDoc[]>(),
    Member.find({ $or: [{ emailMuted: true }, { removed: true }] }).select("_id").lean<MemberDoc[]>(),
    apartFrom(author.id),
  ]);
  const follows = { _id: { $in: followers.map((m) => m._id) } }, skip = [...silent.map((m) => String(m._id)), ...apart, author.id];
  const users = await User.find({ $and: [{ _id: { $nin: skip } }, everyStudent ? { $or: [follows, { role: "student" }] } : follows] }).select("email").lean<UserDoc[]>();
  const quote = postText ? clip(postText, 220) : "Shared a new photo or code snippet.";
  await sendEmailBatch(
    users
      .filter((u) => Boolean(u.email))
      .map((u) => ({
        to: u.email,
        subject: `${author.name} posted on CodeCitadel`,
        heading: `New post from ${author.name}`,
        body: everyStudent ? `${author.name}, a teacher at The Prime Step, just shared something new.` : `${author.name}, who you follow on CodeCitadel, just shared something new.`,
        quote,
        ctaLabel: "Read post",
        ctaPath: `/community/${postId}`,
      })),
  );
}
