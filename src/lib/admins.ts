import type { Role, UserDoc } from "./types";

/** The addresses in ADMIN_EMAILS. They are admins for as long as they are listed, whatever the database says. */
export const adminEmails = () => (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
/** What someone else's account really is. The saved role alone would call an admin from ADMIN_EMAILS a student, so load `role` and `email` and ask here. */
export const roleOf = (u: Pick<UserDoc, "role" | "email">): Role | null => (u.role === "admin" || adminEmails().includes(u.email?.toLowerCase()) ? "admin" : u.role);
