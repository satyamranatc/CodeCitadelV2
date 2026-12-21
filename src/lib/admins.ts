import type { Role, UserDoc } from "./types";

/** The sole supreme Architect of Code Citadel (also an active teacher). */
export const ARCHITECT_EMAIL = "satyamranatc@gmail.com";

/** Only the sole Architect holds the admin (The Architect) role. */
export const adminEmails = () => [ARCHITECT_EMAIL];
export const isArchitectEmail = (email?: string | null) => (email ?? "").trim().toLowerCase() === ARCHITECT_EMAIL;

/** What someone's account really is: only SatyamRanatc is The Architect; any other stale admin row falls back to teacher. */
export const roleOf = (u: Pick<UserDoc, "role" | "email">): Role | null => {
  if (isArchitectEmail(u.email)) return "admin";
  if (u.role === "admin") return "teacher";
  return u.role;
};
