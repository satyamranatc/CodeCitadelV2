import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { AppSession, Device } from "./models";

/**
 * Signing a phone in, the same way big apps do it (OAuth's PKCE). The app invents a secret and sends
 * only its hash. After a normal website sign-in it gets a one-time code, and that code is worthless
 * without the secret, which never left the phone.
 */
const CODE_MS = 2 * 60_000, TOKEN_MS = 90 * 86_400_000;
export const hashOf = (s: string) => createHash("sha256").update(s).digest("base64url");
const secret = () => randomBytes(32).toString("base64url");

export async function makeCode(user: string, verified: boolean, challenge: string) {
  const code = secret();
  await AppSession.create({ _id: hashOf(code), user, verified, kind: "code", challenge, expiresAt: new Date(Date.now() + CODE_MS) } as object);
  return code;
}
/** A code is deleted as it is read, so it works once, even if two requests race. */
export async function trade(code: string, verifier: string) {
  const row = await AppSession.findOneAndDelete({ _id: hashOf(code), kind: "code", expiresAt: { $gt: new Date() } }).lean();
  const given = Buffer.from(hashOf(verifier)), wanted = Buffer.from(row?.challenge ?? "");
  if (!row || given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;
  const token = secret();
  await AppSession.create({ _id: hashOf(token), user: row.user, verified: row.verified, kind: "token", challenge: "", expiresAt: new Date(Date.now() + TOKEN_MS) } as object);
  return token;
}
export const readToken = (token: string) => AppSession.findOne({ _id: hashOf(token), kind: "token", expiresAt: { $gt: new Date() } }).select("user verified").lean().exec();
/** A phone that signs out stops getting that person's notifications at the same moment. */
export const dropToken = (token: string) => Promise.all([AppSession.deleteOne({ _id: hashOf(token), kind: "token" }), Device.deleteMany({ session: hashOf(token) })]);
export const dropAll = (user: string) => Promise.all([AppSession.deleteMany({ user, kind: { $ne: "sheet" } }), Device.deleteMany({ user })]);

/**
 * A key for the owner's own Attendance Sheet app. Its kind is "sheet", so readToken never accepts it: all it can do
 * is read the names in that person's own classes. Making a new one ends the old one.
 */
export async function makeSheetKey(user: string) {
  const key = secret();
  await AppSession.deleteMany({ user, kind: "sheet" });
  await AppSession.create({ _id: hashOf(key), user, verified: true, kind: "sheet", challenge: "", expiresAt: new Date(Date.now() + 365 * 86_400_000) } as object);
  return key;
}
export const readSheetKey = (key: string) => AppSession.findOne({ _id: hashOf(key), kind: "sheet", expiresAt: { $gt: new Date() } }).select("user verified").lean().exec();
export const dropSheetKey = (user: string) => AppSession.deleteMany({ user, kind: "sheet" });
