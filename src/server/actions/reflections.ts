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
      enabledDomains: z.array(z.enum(REFLECTION_DOMAINS)).min(1, "Keep at least one intellectual domain enabled."),
    }),
    input,
    async (data, user) => {
      const saved = await saveReflectionConfig(data, user.id);
      revalidatePath("/admin/aethria");
      return { data: saved, message: "Aethria Insights settings saved." };
    },
  );
}

export async function triggerReflection(input: unknown) {
  return run(
    [...ADMINS],
    z.object({
      sourcePostId: z.string().trim().optional(),
      domain: z.enum(REFLECTION_DOMAINS).optional(),
      publish: z.boolean().default(false),
    }),
    input,
    async ({ sourcePostId, domain, publish }, user) => {
      if (!groqConfigured()) throw new UserError("AI generation is not configured in this environment.");
      await rateLimit("admin-reflection", user.id, 10, 3600);
      const created = await generateReflection({
        ...(sourcePostId && { sourcePostId }),
        ...(domain && { domain }),
        publish,
        triggeredBy: "admin",
      });
      if (!created) throw new UserError("No eligible teacher recommendations found to generate from.");
      revalidatePath("/admin/aethria");
      if (created.status === "published") revalidatePath("/community");
      return {
        data: created,
        message:
          created.status === "published"
            ? "Reflection published to Community."
            : created.status === "pending"
              ? "Preview generated and ready for review."
              : created.status === "rejected"
                ? `Draft rejected by validation: ${created.validationIssues[0] ?? "did not meet editorial rules."}`
                : "Generation failed. Check the history log below.",
      };
    },
  );
}

export async function approveReflectionRun(input: unknown) {
  return run([...ADMINS], z.object({ id: zId }), input, async ({ id }) => {
    const published = await publishPendingReflection(id);
    if (!published) throw new UserError("That preview is no longer pending.");
    revalidatePath("/admin/aethria");
    revalidatePath("/community");
    return { data: published, message: "Published to Ideas Worth Thinking About." };
  });
}

export async function disableReflectionAction(input: unknown) {
  return run([...ADMINS], z.object({ id: zId }), input, async ({ id }) => {
    const updated = await disableReflectionRun(id);
    if (!updated) throw new UserError("Reflection record not found.");
    revalidatePath("/admin/aethria");
    revalidatePath("/community");
    return {
      data: updated,
      message: updated.status === "rejected" ? "Preview discarded." : "Reflection unpublished from Community.",
    };
  });
}
