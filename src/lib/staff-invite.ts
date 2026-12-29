import { isStaffRole } from "./rbac";
import type { Role, StaffInviteDoc } from "./types";

/** An invite by link for somebody who will teach or help run the place: the words, and who may accept it. The link itself is made in server/staff-invite.ts. */

export type InviteRole = StaffInviteDoc["role"];
/** A link travels further than its sender thinks, so it soon stops working by itself. */
export const LASTS_DAYS = 7;
export const OFFER: Record<InviteRole, { /** "as a teacher" */ as: string; heading: string; about: string }> = {
  teacher: { as: "as a teacher", heading: "You’re invited to teach on CodeCitadel", about: "You can create classes, give homework and hold exams, and see how your own students are doing." },
  management: { as: "as a member of the management", heading: "You’re invited to help run CodeCitadel", about: "You can see every teacher and class, and share news with students." },
  management_plus: { as: "as ManagementPlus", heading: "You’re invited to join CodeCitadel as ManagementPlus", about: "You get extended management access across every teacher, class and institute report." },
};
/** What the People page needs to show an open invite. */
export interface InviteView { id: string; role: InviteRole; email: string; name: string; url: string; until: string }

/** "k•••i@gmail.com": enough for its owner to know which address is meant, and not enough for whoever else holds the link. */
export function maskEmail(email: string) {
  const at = email.lastIndexOf("@"), who = email.slice(0, at);
  return `${who[0] ?? ""}•••${who.length > 2 ? who.at(-1) : ""}${email.slice(at)}`;
}
/** Why this person can't accept, in words for them. Empty when they can. Their email has to be confirmed before this is asked. */
export function whyNot(inv: Pick<StaffInviteDoc, "role" | "email">, me: { role: Role | null; email: string; approved: boolean }): string {
  if (me.role === "admin") return "You are The Architect, so there is nothing to accept. Send this link to the person you want to invite.";
  if (inv.email && inv.email !== me.email.trim().toLowerCase()) return `This invite is for ${maskEmail(inv.email)}. Sign out, open the link again, and sign in with that address.`;
  // Somebody whose access was taken away doesn't get it back with a link that was meant for another person.
  if (isStaffRole(me.role) && !me.approved) return "Your access isn’t open right now. Please ask the office.";
  if (me.role === inv.role) return `You are already here ${OFFER[inv.role].as}. You don’t need this invite.`;
  return "";
}
/** Ready to send. WhatsApp opens with these words, and they can still be changed there. */
export function whatsappUrl(inv: InviteView) {
  const text = `Hello${inv.name ? ` ${inv.name}` : ""}! You are invited to join CodeCitadel by The Prime Step ${OFFER[inv.role].as}.\n\nOpen this link, sign in${inv.email ? ` with ${inv.email}` : ""} and tap Accept:\n${inv.url}\n\nThe link works once, until ${inv.until}. Please don’t share it.`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
