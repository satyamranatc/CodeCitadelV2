import "server-only";
import { z } from "zod";
import { connectDb } from "./db";
import { fault, refused } from "./log";
import { can, type Permission } from "./rbac";
import { AuthError, ForbiddenError, requirePermission, requireUser, type ReadyUser } from "./session";
import type { Role } from "./types";

/** An error whose message is safe and useful to show to the person using the app. */
export class UserError extends Error {}
/** Asked too often. `wait` is how many seconds until it works again. */
export class SlowDown extends UserError { constructor(message: string, public wait: number) { super(message); } }

export type Result<T = undefined> = { ok: true; message?: string; data?: T } | { ok: false; message: string };

export const zId = z.string().regex(/^[a-f\d]{24}$/i, "That link is not valid.");
export const zText = (max: number, label = "This field") =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} can be at most ${max} characters.`);
export const zOptional = (max: number) => z.string().trim().max(max).default("");
export const zUrl = z.string().trim().max(1000).regex(/^https?:\/\/\S+$/i, "Links must start with http:// or https://");
export const zLinks = z.array(z.object({ label: zOptional(120), url: zUrl })).max(10).default([]);

/** Runs a mutation with sign-in, role and input checks, and turns failures into readable results. `needs` is for work a role may do only while it holds that permission. */
export async function run<S extends z.ZodType, T>(
  roles: Role[], schema: S, input: unknown,
  handler: (data: z.output<S>, user: ReadyUser) => Promise<{ message?: string; data?: T } | void>, needs?: Permission,
): Promise<Result<T>> {
  try {
    const user = await requireUser(...roles);
    if (needs && !can(user, needs)) throw new ForbiddenError("You don't have permission to do that.", `Somebody signed in as ${user.role} tried something that needs ${needs}`);
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
    await connectDb();
    return { ok: true, ...((await handler(parsed.data, user)) ?? {}) };
  } catch (err) {
    if (err instanceof AuthError) await refused(err.tried);
    if (err instanceof UserError || err instanceof AuthError) return { ok: false, message: err.message };
    if (isRedirect(err)) throw err;
    await fault("action", err);
    return { ok: false, message: "That didn't save. Check your connection and try again." };
  }
}
/** Runs a mutation with sign-in, RBAC permission, and input checks. */
export async function runWithPermission<S extends z.ZodType, T>(
  perms: Permission[], schema: S, input: unknown,
  handler: (data: z.output<S>, user: ReadyUser) => Promise<{ message?: string; data?: T } | void>,
): Promise<Result<T>> {
  try {
    const user = await requirePermission(...perms);
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
    await connectDb();
    return { ok: true, ...((await handler(parsed.data, user)) ?? {}) };
  } catch (err) {
    if (err instanceof AuthError) await refused(err.tried);
    if (err instanceof UserError || err instanceof AuthError) return { ok: false, message: err.message };
    if (isRedirect(err)) throw err;
    await fault("action", err);
    return { ok: false, message: "That didn't save. Check your connection and try again." };
  }
}

const isRedirect = (e: unknown) =>
  typeof e === "object" && e !== null && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_");

/**
 * For routes that change something using the sign-in cookie. Every current browser says where a request came from, so one
 * started by another website is refused even if the cookie came along. Server Actions already have this check from Next.js.
 */
export function refuseOtherSites(req: Request) {
  const from = req.headers.get("sec-fetch-site");
  if (!req.headers.get("authorization") && from && from !== "same-origin") throw new ForbiddenError("Open this from CodeCitadel.");
}

/** Same idea for JSON route handlers. */
export async function api(handler: () => Promise<unknown>) {
  const headers = { "Cache-Control": "no-store" };
  try {
    await connectDb();
    return Response.json(await handler(), { headers });
  } catch (err) {
    if (err instanceof AuthError) await refused(err.tried);
    if (err instanceof AuthError) return Response.json({ message: err.message }, { status: err instanceof ForbiddenError ? 403 : 401, headers });
    if (err instanceof SlowDown) return Response.json({ message: err.message }, { status: 429, headers: { ...headers, "Retry-After": String(err.wait) } });
    if (err instanceof UserError) return Response.json({ message: err.message }, { status: 400, headers });
    if (err instanceof z.ZodError || err instanceof SyntaxError) return Response.json({ message: "Invalid request." }, { status: 400, headers });
    await fault("api", err);
    return Response.json({ message: "Something went wrong on our side." }, { status: 500, headers });
  }
}

/** What was sent as a form. Anything else is a mistake of whoever sent it, not a fault of ours. */
export const formOf = (req: Request) => req.formData().catch(() => { throw new UserError("Invalid request."); });
