import "server-only";
import { cache } from "react";
import { Batch, Exam, User } from "@/lib/models";
import { can } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ExamDoc, UserDoc } from "@/lib/types";

/** What a staff member's reports begin with. Educators see their own; Management and The Architect see institute-wide. */
const own = (user: ReadyUser) => (can(user, "reports:view:institute") ? {} : { teacherId: user.id });
export const classesTaught = cache((user: ReadyUser) => Batch.find({ ...own(user), archivedAt: null }).select("name students teacherId").sort({ name: 1 }).lean<BatchDoc[]>().exec());
export const examsTaught = cache((user: ReadyUser) => Exam.find(own(user)).sort({ startDate: -1 }).limit(300).lean<ExamDoc[]>().exec());
export const studentIds = cache(async (user: ReadyUser) => [...new Set((await classesTaught(user)).flatMap((c) => c.students.map(String)))].slice(0, 400));
export const studentsTaught = cache(async (user: ReadyUser) => User.find({ _id: { $in: await studentIds(user) } }).select("name photo email rollNumber").lean<UserDoc[]>().exec());
