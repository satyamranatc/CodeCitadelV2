"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId } from "@/lib/action";
import { groqConfigured } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";
import { REFLECTION_DOMAINS } from "@/lib/reflections";
import {
  disableReflectionRun,
  generateReflection,
  publishPendingReflection,
  saveReflectionConfig,
} from "@/server/aethria-reflections";

const ADMINS = ["admin", "management", "management_plus"] as const;

export async function updateReflectionSettings(input: unknown) {
  return run(
    [...ADMINS],
    z.object({
      enabled: z.boolean(),
      maxPerDay: z.coerce.number().int().min(1).max(3),
      minGapHours: z.coerce.number().int().min(4).max(72),
      moderationMode: z.boolean(),
      enabledDomains: z.array(z.enum(REFLECTION_DOMAINS)).min(1, "Keep at least one topic."),
    }),
    input,
    async (data, user) => {
      const saved = await saveReflectionConfig(data, user.id);
      revalidatePath("/admin/aethria");
      return { data: saved, message: "Saved" };
    },
  );
}

export async function triggerReflection(input: unknown) {
  return run(
    [...ADMINS],
    z.object({
      sourcePostId: zId.optional(),
      domain: z.enum(REFLECTION_DOMAINS).optional(),
      publish: z.boolean().default(false),
    }),
    input,
    async ({ sourcePostId, domain, publish }, user) => {
      if (!groqConfigured()) throw new UserError("The AI isn’t set up here, so she can’t write.");
      await rateLimit("admin-reflection", user.id, 10, 3600);
      const created = await generateReflection({
        ...(sourcePostId && { sourcePostId }),
        ...(domain && { domain }),
        publish,
        triggeredBy: "admin",
      });
      if (!created) throw new UserError("There is no recommendation left to write about. Ask a teacher to add one.");
      revalidatePath("/admin/aethria");
      if (created.status === "published") revalidatePath("/community");
      return {
        data: created,
        message:
          created.status === "published"
            ? "Published in the community"
            : created.status === "pending"
              ? "Written. Read it, then publish it."
              : created.status === "rejected"
                ? `She wrote one, but it wasn’t good enough. ${created.validationIssues[0] ?? ""}`.trim()
                : "She couldn’t write one just now. Try again in a minute.",
      };
    },
  );
}

export async function approveReflectionRun(input: unknown) {
  return run([...ADMINS], z.object({ id: zId }), input, async ({ id }) => {
    const published = await publishPendingReflection(id);
    if (!published) throw new UserError("That one isn’t waiting any more.");
    revalidatePath("/admin/aethria");
    revalidatePath("/community");
    return { data: published, message: "Published in the community" };
  });
}

export async function disableReflectionAction(input: unknown) {
  return run([...ADMINS], z.object({ id: zId }), input, async ({ id }) => {
    const updated = await disableReflectionRun(id);
    if (!updated) throw new UserError("That one isn’t here any more.");
    revalidatePath("/admin/aethria");
    revalidatePath("/community");
    return {
      data: updated,
      message: updated.status === "rejected" ? "Thrown away" : "Taken down",
    };
  });
}
