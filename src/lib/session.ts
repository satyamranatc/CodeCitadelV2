import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { roleOf } from "./admins";
import { hashOf, readToken } from "./app-token";
import { auth0 } from "./auth0";
import { cached } from "./cached";
import { after } from "next/server";
import { connectDb } from "./db";
import { DEV_COOKIE, devAuthEnabled } from "./dev-auth";
import { User } from "./models";
import { nameProblem, tidyName } from "./person-name";
import { withReturnTo } from "./nav";
import { googlePhoto } from "./photo";
import { canAny, isManagementRole, isStaffRole, roleAllowed, type Permission, type PermissionOverrides } from "./rbac";
import type { Role, UserDoc } from "./types";

export interface SessionUser {
  id: string; name: string; email: string; photo: string; photoHidden: boolean; role: Role | null;
  approved: boolean; rollNumber: string; className: string; permissions?: PermissionOverrides;
}

export class AuthError extends Error { /** What the Activity log says about it. Empty for somebody who only isn't signed in. */ constructor(message: string, readonly tried = "") { super(message); } }
/** Signed in, but this isn't theirs to do. Signing in again won't help, so it answers 403 and not 401. */
export class ForbiddenError extends AuthError {}

export function toSession(user: UserDoc, emailVerified: boolean): SessionUser {
  // The Architect is known by the email, so that counts only once it is confirmed. An old admin row that isn't theirs is a teacher either way.
  const role = emailVerified ? roleOf(user) : user.role === "admin" ? "teacher" : user.role;
  return {
    id: String(user._id), name: user.name, email: user.email, photo: user.photo || "", photoHidden: Boolean(user.photoHidden),
    // Staff accounts given to an email address open only once that address is confirmed.
    role, approved: (role !== "teacher" && !isManagementRole(role)) || (user.isApproved && (emailVerified || !user.addedAsTeacher)), rollNumber: user.rollNumber || "",
    className: user.class || "", ...(user.permissions && { permissions: user.permissions }),
  };
}

type Lookup = { state: "anonymous" | "unverified" } | { state: "ok"; user: SessionUser; verified: boolean; /** From the phone app. */ app?: true };

/**
 * Identity comes only from the encrypted Auth0 session cookie or, in the phone app, from the secret
 * token that app was given after a normal sign-in. Nothing else that is sent can name a user. An existing account is matched by email only when
 * Auth0 says that email is verified, otherwise anyone could register someone else's address.
 */
const lookup = cache(async (recent = false): Promise<Lookup> => {
  const read = (key: string, load: () => Promise<UserDoc | null>) => (recent ? cached(`user:${key}`, 30_000, load) : load());
  // Reading cookies first keeps every page that asks "who is this?" out of the static build,
  // even when the build machine has no Auth0 settings.
  const jar = await cookies();
  const token = (await headers()).get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (token) {
    await connectDb();
    const session = await (recent ? cached(`app:${hashOf(token)}`, 30_000, () => readToken(token)) : readToken(token));
    const user = session && (await read(String(session.user), () => User.findById(session.user).lean<UserDoc>().exec()));
    return user ? { state: "ok", user: toSession(user, session.verified), verified: session.verified, app: true } : { state: "anonymous" };
  }
  if (devAuthEnabled) {
    const id = jar.get(DEV_COOKIE)?.value;
    if (id && isValidObjectId(id)) {
      await connectDb();
      const user = await read(id, () => User.findById(id).lean<UserDoc>().exec());
      if (user) return { state: "ok", user: toSession(user, true), verified: true };
    }
  }
  const profile = auth0 ? (await auth0.getSession())?.user : undefined;
  if (!profile?.sub) return { state: "anonymous" };

  await connectDb();
  const verified = profile.email_verified === true;
  const bySub = await read(profile.sub, () => (async () =>
    // Two steps, because only the first has an index: asked together, every request would read the whole user list.
    (await User.findOne({ auth0Id: profile.sub }).lean<UserDoc>().exec()) ?? User.findOne({ externalId: profile.sub }).lean<UserDoc>().exec())());
  const photo = googlePhoto(profile.picture);
  // Written only when it changes, so people who joined before photos were shown get theirs on their next visit. Custom uploads are never overwritten.
  if (bySub && photo && !bySub.photoHidden && !bySub.photoCustom && bySub.photo !== photo) { await User.updateOne({ _id: bySub._id, photoHidden: { $ne: true }, photoCustom: { $ne: true } }, { $set: { photo } }); bySub.photo = photo; }
  if (bySub) return { state: "ok", user: toSession(bySub, verified), verified };

  const email = profile.email?.trim().toLowerCase();
  if (!email || !verified) return { state: "unverified" };

  // This is also how a teacher the admin added by email gets their account: it is already waiting here, without a sign-in.
  const byEmail = await User.findOneAndUpdate(
    { email }, { $set: { auth0Id: profile.sub } }, { returnDocument: "after" },
  ).lean<UserDoc>();
  const ownName = tidyName(profile.name || "");
  if (byEmail?.addedAsTeacher && ownName && byEmail.name === email.split("@")[0]) { await User.updateOne({ _id: byEmail._id }, { $set: { name: ownName } }); byEmail.name = ownName; }
  if (byEmail) return { state: "ok", user: toSession(byEmail, true), verified: true };

  try {
    const created = await User.create({
      auth0Id: profile.sub, externalId: profile.sub, email,
      name: tidyName(profile.name || profile.nickname || ""),
      profileImage: profile.picture ?? "", ...(photo && { photo }),
    });
    return { state: "ok", user: toSession(created.toObject() as UserDoc, true), verified: true };
  } catch (err) {
    // Two tabs signing in at once: the other request created the account first.
    const existing = await User.findOne({ email }).lean<UserDoc>();
    if (existing) return { state: "ok", user: toSession(existing, true), verified: true };
    throw err;
  }
});

export async function getUser() {
  const result = await lookup();
  return result.state === "ok" ? result.user : null;
}

/** For signing a phone in: the whole answer, including whether Auth0 has confirmed the email. */
export const whoIsThis = () => lookup();

export type ReadyUser = SessionUser & { role: Role };

/** For pages: sends the visitor to whichever step they still need to finish. */
export async function requirePageUser(...roles: Role[]): Promise<ReadyUser> {
  const result = await lookup();
  const back = (await headers()).get("x-pathname");
  if (result.state === "anonymous") redirect(withReturnTo("/login", back));
  if (result.state !== "ok") redirect("/verify-email");
  const { user } = result;
  if (!user.role) redirect(withReturnTo("/onboarding", back));
  if (!user.approved) redirect(withReturnTo("/pending", back));
  if (!roleAllowed(user.role, roles)) redirect(`/dashboard?closed=${roles.includes("teacher") ? "teacher" : roles[0]}`);
  return user as ReadyUser;
}

/** A student whose name isn't their full name yet. Asked on the way to the dashboard, never in the middle of an exam or a live class. */
export const needsName = (u: Pick<SessionUser, "role" | "name">) => u.role === "student" && nameProblem(u.name) !== null;

/** For server actions and route handlers: throws instead of redirecting. */
export const requireUser = (...roles: Role[]) => checkUser(roles, false);
/**
 * For requests a screen repeats on its own (exam autosave, live class, monitor). The account may be
 * up to 30 seconds old, so a role change or removal takes that long to reach an open exam or class.
 */
export const requirePollingUser = (...roles: Role[]) => checkUser(roles, true);

async function checkUser(roles: Role[], recent: boolean): Promise<ReadyUser> {
  const result = await lookup(recent);
  const user = result.state === "ok" ? result.user : null;
  if (!user) throw new AuthError("Your session has ended. Sign in again.");
  if (!user.role || !user.approved) throw new ForbiddenError("Your account is not active yet.");
  if (!roleAllowed(user.role, roles)) throw new ForbiddenError("You don't have access to do that.", `Somebody signed in as ${user.role} tried something only for ${roles.join(", ")}`);
  if (result.state === "ok" && result.app) after(async () => (await import("@/server/presence")).seenInApp(user.id));
  return user as ReadyUser;
}
/** For pages: requires one of the given RBAC permissions. */
export async function requirePagePermission(...perms: Permission[]): Promise<ReadyUser> {
  const user = await requirePageUser();
  if (perms.length && !canAny(user, perms)) redirect("/dashboard?closed=permission");
  return user;
}

/** For server actions and route handlers: requires one of the given RBAC permissions. */
export async function requirePermission(...perms: Permission[]): Promise<ReadyUser> {
  const user = await checkUser([], false);
  if (perms.length && !canAny(user, perms)) throw new ForbiddenError("You don't have permission to do that.", `Somebody signed in as ${user.role} tried something that needs ${perms.join(" or ")}`);
  return user;
}

export const isStaff = (u: { role: Role | null }) => isStaffRole(u.role);
