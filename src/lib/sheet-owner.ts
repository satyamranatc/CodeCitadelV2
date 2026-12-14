import type { UserDoc } from "./types";
/** The Attendance Sheet app belongs to one person. This is the number CodeCitadel gave their account, which nobody can change, and for everyone else the feature doesn't exist. */
const OWNER = "STU-342695";
export const ownsSheet = (u: Pick<UserDoc, "role" | "rollNumber">) => (u.role === "admin" || u.role === "teacher") && u.rollNumber === OWNER;
