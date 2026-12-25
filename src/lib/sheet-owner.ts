import type { UserDoc } from "./types";
/** The Attendance Sheet app belongs to The Architect alone. This is the number CodeCitadel gave that account, which nobody can change. For everyone else, teachers and management too, the feature doesn't exist. */
const OWNER = "STU-342695";
export const ownsSheet = (u: Pick<UserDoc, "role" | "rollNumber">) => u.role === "admin" && u.rollNumber === OWNER;
