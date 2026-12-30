"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId } from "@/lib/action";
import { AcademicIntervention, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";

const MANAGERS = ["management", "management_plus", "admin"] as const;

export async function logAcademicIntervention(input: unknown) {
  return run(
    [...MANAGERS],
    z.object({
      studentId: zId,
      batchId: zId.optional(),
      category: z.enum(["attendance", "academics", "assignments", "engagement", "mentoring"]),
      note: z.string().trim().min(5, "Add a brief observation or action plan.").max(1000),
    }),
    input,
    async ({ studentId, batchId, category, note }, user) => {
      await rateLimit("mgmt-intervention", user.id, 60, 3600);
      const exists = await User.exists({ _id: studentId });
      if (!exists) throw new UserError("Student not found.");
      const created = await AcademicIntervention.create({
        studentId,
        batchId: batchId ?? null,
        category,
        status: "open",
        note,
        outcome: "",
        createdBy: user.id,
        createdByName: user.name,
      });
      revalidatePath(`/management/students/${studentId}`);
      revalidatePath("/dashboard");
      return {
        data: {
          id: String(created._id),
          category: created.category,
          status: created.status,
          note: created.note,
          outcome: "",
          createdByName: created.createdByName,
          createdAt: new Date(created.createdAt).toISOString(),
          resolvedAt: null,
        },
        message: "Academic intervention logged.",
      };
    },
  );
}

export async function updateInterventionStatus(input: unknown) {
  return run(
    [...MANAGERS],
    z.object({
      id: zId,
      studentId: zId,
      status: z.enum(["open", "in_progress", "resolved"]),
      outcome: z.string().trim().max(600).optional(),
    }),
    input,
    async ({ id, studentId, status, outcome }) => {
      const updated = await AcademicIntervention.findOneAndUpdate(
        { _id: id, studentId },
        {
          $set: {
            status,
            ...(outcome !== undefined && { outcome }),
            resolvedAt: status === "resolved" ? new Date() : null,
          },
        },
        { returnDocument: "after" },
      ).lean();
      if (!updated) throw new UserError("Intervention record not found.");
      revalidatePath(`/management/students/${studentId}`);
      revalidatePath("/dashboard");
      return {
        data: {
          id: String(updated._id),
          status: updated.status,
          outcome: updated.outcome ?? "",
          resolvedAt: updated.resolvedAt ? new Date(updated.resolvedAt).toISOString() : null,
        },
        message: status === "resolved" ? "Marked resolved." : "Status updated.",
      };
    },
  );
}
